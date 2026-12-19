const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_dz_123";
const BOB_UID = "bob_dz_456";

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

function validProfilePayload(uid, ts) {
  return {
    userId: uid,
    displayName: "أمين بن علي",
    email: "amine@example.com",
    jobTitle: "مهندس برمجيات",
    payMode: "MONTHLY",
    baseSalaryDzd: 65000.0,
    standardDailyHours: 8.0,
    standardWorkDaysPerMonth: 22,
    weekendDays: "5,6",
    overtimeMultiplier: 1.5,
    applyCnas: true,
    applyIrg: true,
    createdAt: ts,
    updatedAt: ts,
  };
}

function validWorkDayPayload(uid, ts) {
  return {
    userId: uid,
    monthKey: "2026-12",
    dateKey: "2026-12-11",
    dayOfMonth: 11,
    status: "WORKED",
    startTime: "08:00",
    endTime: "16:00",
    regularHours: 8.0,
    overtimeHours: 2.0,
    note: "عمل إضافي في المشروع",
    createdAt: ts,
    updatedAt: ts,
  };
}

function validAdjustmentPayload(uid, ts) {
  return {
    userId: uid,
    monthKey: "2026-12",
    title: "منحة المردودية",
    category: "BONUS",
    amountDzd: 8000.0,
    dateKey: "2026-12-11",
    createdAt: ts,
    updatedAt: ts,
  };
}

test("Unauthenticated user cannot read or write any collection", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  const ts = new Date(Date.now() - 2000);

  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).set(validProfilePayload(ALICE_UID, ts))
  );
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).collection("work_days").get()
  );
  await assertFails(
    unauthDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("payroll_adjustments")
      .get()
  );
});

test("Owner can create, read, and partially update WorkProfile while shadow/immutable writes fail", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const created = new Date(Date.now() - 10000);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set(validProfilePayload(ALICE_UID, created))
  );
  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).get());

  // Listing /users root collection must be denied
  await assertFails(aliceDb.collection("users").get());

  // Valid partial update
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).update({
      baseSalaryDzd: 70000.0,
      applyIrg: false,
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Ghost field rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      isAdmin: true,
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Immutable createdAt mutation rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      createdAt: new Date(Date.now() - 500),
      updatedAt: new Date(Date.now() - 500),
    })
  );
});

test("Owner can create, list with monthKey filter, update, and delete WorkDayEntry", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const created = new Date(Date.now() - 10000);

  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("work_days")
      .doc("2026-12-11")
      .set(validWorkDayPayload(ALICE_UID, created))
  );

  // Matches Kotlin query
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("work_days")
      .where("monthKey", "==", "2026-12")
      .get()
  );

  // Partial update
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("work_days")
      .doc("2026-12-11")
      .update({
        status: "OVERTIME",
        overtimeHours: 3.0,
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Reject @DocumentId 'id' inside payload
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("work_days")
      .doc("2026-12-12")
      .set({
        id: "2026-12-12",
        ...validWorkDayPayload(ALICE_UID, created),
        dateKey: "2026-12-12",
        dayOfMonth: 12,
      })
  );

  // Reject future timestamp
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("work_days")
      .doc("2026-12-13")
      .set({
        ...validWorkDayPayload(ALICE_UID, new Date(Date.now() + 60000)),
        dateKey: "2026-12-13",
        dayOfMonth: 13,
      })
  );

  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("work_days")
      .doc("2026-12-11")
      .delete()
  );
});

test("Owner can manage PayrollAdjustment and cross-user access is strictly denied", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const created = new Date(Date.now() - 10000);

  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("payroll_adjustments")
      .doc("adj_1")
      .set(validAdjustmentPayload(ALICE_UID, created))
  );

  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("payroll_adjustments")
      .where("monthKey", "==", "2026-12")
      .get()
  );

  // Bob cannot read, list, write, or delete Alice's data
  await assertFails(bobDb.collection("users").doc(ALICE_UID).get());
  await assertFails(
    bobDb.collection("users").doc(ALICE_UID).collection("work_days").get()
  );
  await assertFails(
    bobDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("payroll_adjustments")
      .doc("adj_1")
      .get()
  );
  await assertFails(
    bobDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("payroll_adjustments")
      .doc("adj_1")
      .delete()
  );

  // Reject invalid amount <= 0
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("payroll_adjustments")
      .doc("adj_bad")
      .set({
        ...validAdjustmentPayload(ALICE_UID, created),
        amountDzd: -500,
      })
  );
});
