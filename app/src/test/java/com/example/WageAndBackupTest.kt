package com.example

import com.example.data.local.DayStatus
import com.example.data.local.MonthRecord
import com.example.data.local.WorkDayRecord
import com.example.data.util.BackupManager
import com.example.data.util.BackupPayload
import com.example.data.util.WageCalculator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WageAndBackupTest {

    @Test
    fun `ten worked days at 1500 dzd equals exactly 15000 dzd`() {
        assertEquals(15000L, WageCalculator.calculateTotalWage(10, 1500L))
        assertEquals(10000L, WageCalculator.calculateTotalWage(10, 1000L))
        assertEquals(20000L, WageCalculator.calculateTotalWage(10, 2000L))
        assertEquals(0L, WageCalculator.calculateTotalWage(0, 1500L))
    }

    @Test
    fun `month summary excludes off days from wage calculation`() {
        val workedDays = (1..10).map { d ->
            WorkDayRecord(
                dateKey = WageCalculator.formatDateKey(2026, 11, d),
                monthKey = "2026-12",
                dayOfMonth = d,
                status = DayStatus.WORKED.name,
                recordedAtMillis = 1700000000000L + d
            )
        }
        val offDays = (11..15).map { d ->
            WorkDayRecord(
                dateKey = WageCalculator.formatDateKey(2026, 11, d),
                monthKey = "2026-12",
                dayOfMonth = d,
                status = DayStatus.OFF.name,
                recordedAtMillis = 1700000000000L + d
            )
        }

        val summary = WageCalculator.calculateMonthSummary(
            monthKey = "2026-12",
            year = 2026,
            monthZeroBased = 11,
            dailyWageDzd = 1500L,
            days = workedDays + offDays
        )

        assertEquals(10, summary.workedDays)
        assertEquals(5, summary.offDays)
        assertEquals(15000L, summary.totalWageDzd)
    }

    @Test
    fun `all time summary preserves multiple months with different daily wages`() {
        val months = listOf(
            MonthRecord("2026-11", 2026, 10, 1000L, 1000L, 1000L),
            MonthRecord("2026-12", 2026, 11, 2000L, 2000L, 2000L)
        )
        val days = listOf(
            WorkDayRecord("2026-11-01", "2026-11", 1, DayStatus.WORKED.name, 1001L),
            WorkDayRecord("2026-11-02", "2026-11", 2, DayStatus.WORKED.name, 1002L),
            WorkDayRecord("2026-11-03", "2026-11", 3, DayStatus.OFF.name, 1003L),
            WorkDayRecord("2026-12-01", "2026-12", 1, DayStatus.WORKED.name, 2001L)
        )

        val allTime = WageCalculator.calculateAllTimeSummary(months, days)

        assertEquals(2, allTime.totalMonthsCount)
        assertEquals(3, allTime.totalWorkedDays)
        assertEquals(1, allTime.totalOffDays)
        // (2 * 1000) + (1 * 2000) = 4000 DZD
        assertEquals(4000L, allTime.totalEarningsDzd)
    }

    @Test
    fun `csv export and email subject preserve months days wages and notes`() {
        val months = listOf(
            MonthRecord("2026-12", 2026, 11, 1500L, 1765000000000L, 1765000001000L)
        )
        val days = listOf(
            WorkDayRecord(
                dateKey = "2026-12-10",
                monthKey = "2026-12",
                dayOfMonth = 10,
                status = DayStatus.WORKED.name,
                recordedAtMillis = 1765500000000L,
                note = "ورشة الجزائر الوسطى"
            ),
            WorkDayRecord(
                dateKey = "2026-12-11",
                monthKey = "2026-12",
                dayOfMonth = 11,
                status = DayStatus.OFF.name,
                recordedAtMillis = 1765586400000L,
                note = ""
            )
        )

        val csvAr = BackupManager.buildCsvReport(months, days, isArabic = true)
        val csvEn = BackupManager.buildCsvReport(months, days, isArabic = false)

        assertTrue(csvAr.contains("2026-12-10"))
        assertTrue(csvAr.contains("1500"))
        assertTrue(csvAr.contains("ورشة الجزائر الوسطى"))
        assertTrue(csvEn.contains("WORKED"))
        assertTrue(csvEn.contains("OFF"))

        val summary = WageCalculator.calculateMonthSummary("2026-12", 2026, 11, 1500L, days)
        assertTrue(BackupManager.buildEmailSubject(summary, true).contains("SIRAJ DZ"))
        assertTrue(BackupManager.buildEmailSubject(summary, false).contains("December 2026"))
    }

    @Test
    fun `report text includes exact arabic and english totals`() {
        val summary = WageCalculator.calculateMonthSummary(
            monthKey = "2026-12",
            year = 2026,
            monthZeroBased = 11,
            dailyWageDzd = 1500L,
            days = (1..10).map {
                WorkDayRecord("2026-12-${String.format("%02d", it)}", "2026-12", it, DayStatus.WORKED.name, 1000L)
            }
        )
        val allTime = WageCalculator.calculateAllTimeSummary(
            months = listOf(MonthRecord("2026-12", 2026, 11, 1500L, 1000L, 1000L)),
            allDays = (1..10).map {
                WorkDayRecord("2026-12-${String.format("%02d", it)}", "2026-12", it, DayStatus.WORKED.name, 1000L)
            }
        )

        val arText = BackupManager.buildShareReportText(summary, emptyList(), allTime, isArabic = true)
        val enText = BackupManager.buildShareReportText(summary, emptyList(), allTime, isArabic = false)

        assertTrue(arText.contains("SIRAJ DZ"))
        assertTrue(arText.contains("15,000 دج"))
        assertTrue(enText.contains("15,000 DZD"))
    }
}
