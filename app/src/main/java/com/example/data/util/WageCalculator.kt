package com.example.data.util

import com.example.data.local.DayStatus
import com.example.data.local.MonthRecord
import com.example.data.local.WorkDayRecord
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class MonthSummary(
    val monthKey: String,
    val year: Int,
    val monthZeroBased: Int,
    val dailyWageDzd: Long,
    val workedDays: Int,
    val offDays: Int,
    val totalWageDzd: Long
)

data class AllTimeSummary(
    val totalWorkedDays: Int,
    val totalOffDays: Int,
    val totalEarningsDzd: Long,
    val totalMonthsCount: Int,
    val monthlySummaries: List<MonthSummary>
)

object WageCalculator {

    val PRESET_WAGES_DZD = listOf(1000L, 1500L, 2000L)

    private val arabicMonths = listOf(
        "جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان",
        "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    )

    private val englishMonths = listOf(
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    )

    /**
     * Exact formula: Total Wage = Number of Worked Days × Daily Wage (DZD).
     * Example: 10 worked days × 1500 DZD = 15000 DZD.
     */
    fun calculateTotalWage(workedDays: Int, dailyWageDzd: Long): Long {
        val safeDays = workedDays.coerceAtLeast(0).toLong()
        val safeWage = dailyWageDzd.coerceAtLeast(0L)
        return safeDays * safeWage
    }

    fun calculateMonthSummary(
        monthKey: String,
        year: Int,
        monthZeroBased: Int,
        dailyWageDzd: Long,
        days: List<WorkDayRecord>
    ): MonthSummary {
        val workedDays = days.count { it.resolvedStatus() == DayStatus.WORKED }
        val offDays = days.count { it.resolvedStatus() == DayStatus.OFF }
        val totalWage = calculateTotalWage(workedDays, dailyWageDzd)
        return MonthSummary(
            monthKey = monthKey,
            year = year,
            monthZeroBased = monthZeroBased,
            dailyWageDzd = dailyWageDzd.coerceAtLeast(0L),
            workedDays = workedDays,
            offDays = offDays,
            totalWageDzd = totalWage
        )
    }

    fun calculateAllTimeSummary(
        months: List<MonthRecord>,
        allDays: List<WorkDayRecord>
    ): AllTimeSummary {
        val daysByMonth = allDays.groupBy { it.monthKey }
        val monthMap = months.associateBy { it.monthKey }

        val allMonthKeys = (months.map { it.monthKey } + daysByMonth.keys).distinct()
            .sortedDescending()

        val summaries = allMonthKeys.mapNotNull { key ->
            val parsed = parseMonthKey(key) ?: return@mapNotNull null
            val monthRecord = monthMap[key]
            val days = daysByMonth[key].orEmpty()
            val wage = monthRecord?.dailyWageDzd ?: 0L
            calculateMonthSummary(
                monthKey = key,
                year = monthRecord?.year ?: parsed.first,
                monthZeroBased = monthRecord?.monthZeroBased ?: parsed.second,
                dailyWageDzd = wage,
                days = days
            )
        }

        val totalWorked = allDays.count { it.resolvedStatus() == DayStatus.WORKED }
        val totalOff = allDays.count { it.resolvedStatus() == DayStatus.OFF }
        val totalEarnings = summaries.sumOf { it.totalWageDzd }

        return AllTimeSummary(
            totalWorkedDays = totalWorked,
            totalOffDays = totalOff,
            totalEarningsDzd = totalEarnings,
            totalMonthsCount = summaries.size,
            monthlySummaries = summaries
        )
    }

    fun formatMonthKey(year: Int, monthZeroBased: Int): String =
        String.format(Locale.US, "%04d-%02d", year, monthZeroBased + 1)

    fun formatDateKey(year: Int, monthZeroBased: Int, dayOfMonth: Int): String =
        String.format(Locale.US, "%04d-%02d-%02d", year, monthZeroBased + 1, dayOfMonth)

    fun parseMonthKey(monthKey: String): Pair<Int, Int>? {
        val parts = monthKey.split("-")
        if (parts.size != 2) return null
        val year = parts[0].toIntOrNull() ?: return null
        val monthOneBased = parts[1].toIntOrNull() ?: return null
        if (monthOneBased !in 1..12) return null
        return year to (monthOneBased - 1)
    }

    fun formatMonthTitle(year: Int, monthZeroBased: Int, isArabic: Boolean): String {
        val list = if (isArabic) arabicMonths else englishMonths
        val name = list.getOrElse(monthZeroBased) { "" }
        return "$name $year"
    }

    fun formatDzd(amount: Long, isArabic: Boolean): String {
        val formatter = NumberFormat.getIntegerInstance(Locale.US)
        val numberStr = formatter.format(amount)
        return if (isArabic) "$numberStr دج" else "$numberStr DZD"
    }

    fun formatPlainNumber(amount: Long): String =
        NumberFormat.getIntegerInstance(Locale.US).format(amount)

    fun formatTimestamp(millis: Long): String {
        if (millis <= 0L) return "—"
        val sdf = SimpleDateFormat("dd/MM/yyyy • HH:mm:ss", Locale.US)
        return sdf.format(Date(millis))
    }

    fun formatShortTime(millis: Long): String {
        if (millis <= 0L) return "—"
        val sdf = SimpleDateFormat("HH:mm", Locale.US)
        return sdf.format(Date(millis))
    }
}
