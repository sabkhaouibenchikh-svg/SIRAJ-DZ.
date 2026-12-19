package com.example.data.repository

import com.example.data.local.AppSettingsEntity
import com.example.data.local.DayStatus
import com.example.data.local.MonthRecord
import com.example.data.local.SirajDao
import com.example.data.local.WorkDayRecord
import com.example.data.util.BackupPayload
import com.example.data.util.WageCalculator
import kotlinx.coroutines.flow.Flow

class SirajRepository(private val dao: SirajDao) {

    fun observeAllMonths(): Flow<List<MonthRecord>> = dao.observeAllMonths()

    fun observeMonth(monthKey: String): Flow<MonthRecord?> = dao.observeMonth(monthKey)

    fun observeDaysForMonth(monthKey: String): Flow<List<WorkDayRecord>> =
        dao.observeDaysForMonth(monthKey)

    fun observeAllDays(): Flow<List<WorkDayRecord>> = dao.observeAllDays()

    fun observeTotalWorkedDaysAllTime(): Flow<Int> = dao.observeTotalWorkedDaysAllTime()

    fun observeSettings(): Flow<AppSettingsEntity?> = dao.observeSettings()

    suspend fun ensureMonthExists(
        year: Int,
        monthZeroBased: Int,
        overrideDailyWageDzd: Long? = null
    ): MonthRecord {
        val monthKey = WageCalculator.formatMonthKey(year, monthZeroBased)
        val existing = dao.getMonthOnce(monthKey)
        if (existing != null) {
            return existing
        }
        val settings = dao.getSettingsOnce()
        val initialWage = (overrideDailyWageDzd ?: settings?.lastDailyWageDzd ?: 0L).coerceAtLeast(0L)
        val now = System.currentTimeMillis()
        val newMonth = MonthRecord(
            monthKey = monthKey,
            year = year,
            monthZeroBased = monthZeroBased,
            dailyWageDzd = initialWage,
            createdAtMillis = now,
            updatedAtMillis = now
        )
        dao.insertMonthIfMissing(newMonth)
        return dao.getMonthOnce(monthKey) ?: newMonth
    }

    suspend fun createOrOpenMonth(year: Int, monthZeroBased: Int, dailyWageDzd: Long): MonthRecord {
        val monthKey = WageCalculator.formatMonthKey(year, monthZeroBased)
        val safeWage = dailyWageDzd.coerceIn(0L, 1_000_000L)
        val now = System.currentTimeMillis()
        val existing = dao.getMonthOnce(monthKey)
        if (existing == null) {
            val record = MonthRecord(
                monthKey = monthKey,
                year = year,
                monthZeroBased = monthZeroBased,
                dailyWageDzd = safeWage,
                createdAtMillis = now,
                updatedAtMillis = now
            )
            dao.upsertMonth(record)
        } else {
            dao.updateMonthWage(monthKey, safeWage, now)
        }
        val currentSettings = dao.getSettingsOnce() ?: AppSettingsEntity()
        dao.upsertSettings(currentSettings.copy(lastDailyWageDzd = safeWage))
        return dao.getMonthOnce(monthKey) ?: MonthRecord(monthKey, year, monthZeroBased, safeWage, now, now)
    }

    suspend fun updateDailyWageForMonth(year: Int, monthZeroBased: Int, dailyWageDzd: Long) {
        val safeWage = dailyWageDzd.coerceIn(0L, 1_000_000L)
        val monthKey = WageCalculator.formatMonthKey(year, monthZeroBased)
        val now = System.currentTimeMillis()
        val existing = dao.getMonthOnce(monthKey)
        if (existing == null) {
            dao.upsertMonth(
                MonthRecord(
                    monthKey = monthKey,
                    year = year,
                    monthZeroBased = monthZeroBased,
                    dailyWageDzd = safeWage,
                    createdAtMillis = now,
                    updatedAtMillis = now
                )
            )
        } else {
            dao.updateMonthWage(monthKey, safeWage, now)
        }
        val currentSettings = dao.getSettingsOnce() ?: AppSettingsEntity()
        dao.upsertSettings(currentSettings.copy(lastDailyWageDzd = safeWage))
    }

    /**
     * Tap cycle:
     * - Empty / Unmarked -> WORKED (✓)
     * - WORKED -> OFF (✕)
     * - OFF -> Clear (Unmarked)
     * Always records the exact tap timestamp (millis).
     */
    suspend fun toggleDayStatus(
        year: Int,
        monthZeroBased: Int,
        dayOfMonth: Int
    ): Pair<DayStatus?, Long> {
        ensureMonthExists(year, monthZeroBased)
        val monthKey = WageCalculator.formatMonthKey(year, monthZeroBased)
        val dateKey = WageCalculator.formatDateKey(year, monthZeroBased, dayOfMonth)
        val now = System.currentTimeMillis()
        val existing = dao.getDayOnce(dateKey)

        return when {
            existing == null -> {
                dao.upsertDay(
                    WorkDayRecord(
                        dateKey = dateKey,
                        monthKey = monthKey,
                        dayOfMonth = dayOfMonth,
                        status = DayStatus.WORKED.name,
                        recordedAtMillis = now,
                        note = ""
                    )
                )
                DayStatus.WORKED to now
            }
            existing.resolvedStatus() == DayStatus.WORKED -> {
                dao.upsertDay(
                    existing.copy(
                        status = DayStatus.OFF.name,
                        recordedAtMillis = now
                    )
                )
                DayStatus.OFF to now
            }
            else -> {
                dao.deleteDay(dateKey)
                null to now
            }
        }
    }

    suspend fun setDayStatus(
        year: Int,
        monthZeroBased: Int,
        dayOfMonth: Int,
        status: DayStatus?,
        note: String
    ) {
        ensureMonthExists(year, monthZeroBased)
        val monthKey = WageCalculator.formatMonthKey(year, monthZeroBased)
        val dateKey = WageCalculator.formatDateKey(year, monthZeroBased, dayOfMonth)
        val now = System.currentTimeMillis()

        if (status == null) {
            dao.deleteDay(dateKey)
        } else {
            dao.upsertDay(
                WorkDayRecord(
                    dateKey = dateKey,
                    monthKey = monthKey,
                    dayOfMonth = dayOfMonth,
                    status = status.name,
                    recordedAtMillis = now,
                    note = note.trim().take(200)
                )
            )
        }
    }

    suspend fun updateLanguage(languageCode: String) {
        val code = if (languageCode == "en") "en" else "ar"
        val current = dao.getSettingsOnce() ?: AppSettingsEntity()
        dao.upsertSettings(current.copy(languageCode = code))
    }

    suspend fun markBackupSaved(timestampMillis: Long = System.currentTimeMillis()) {
        val current = dao.getSettingsOnce() ?: AppSettingsEntity()
        dao.upsertSettings(current.copy(lastBackupAtMillis = timestampMillis))
    }

    suspend fun buildBackupPayload(): BackupPayload {
        val settings = dao.getSettingsOnce() ?: AppSettingsEntity()
        return BackupPayload(
            exportedAtMillis = System.currentTimeMillis(),
            languageCode = settings.languageCode,
            lastDailyWageDzd = settings.lastDailyWageDzd,
            months = dao.getAllMonthsOnce(),
            workDays = dao.getAllDaysOnce()
        )
    }

    suspend fun restoreBackupPayload(payload: BackupPayload) {
        if (payload.months.isNotEmpty()) {
            dao.upsertMonths(payload.months)
        }
        if (payload.workDays.isNotEmpty()) {
            dao.upsertDays(payload.workDays)
        }
        val current = dao.getSettingsOnce() ?: AppSettingsEntity()
        dao.upsertSettings(
            current.copy(
                languageCode = if (payload.languageCode == "en") "en" else "ar",
                lastDailyWageDzd = payload.lastDailyWageDzd.coerceAtLeast(0L)
            )
        )
    }
}
