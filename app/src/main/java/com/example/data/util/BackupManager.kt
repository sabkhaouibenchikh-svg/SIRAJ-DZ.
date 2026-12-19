package com.example.data.util

import com.example.data.local.DayStatus
import com.example.data.local.MonthRecord
import com.example.data.local.WorkDayRecord
import org.json.JSONArray
import org.json.JSONObject

data class BackupPayload(
    val version: Int = 1,
    val app: String = "SIRAJ DZ",
    val exportedAtMillis: Long,
    val languageCode: String,
    val lastDailyWageDzd: Long,
    val months: List<MonthRecord>,
    val workDays: List<WorkDayRecord>
)

object BackupManager {

    fun encodeToJson(payload: BackupPayload): String {
        val root = JSONObject().apply {
            put("app", payload.app)
            put("version", payload.version)
            put("exportedAtMillis", payload.exportedAtMillis)
            put("languageCode", payload.languageCode)
            put("lastDailyWageDzd", payload.lastDailyWageDzd)

            val monthsArray = JSONArray()
            payload.months.forEach { month ->
                monthsArray.put(
                    JSONObject().apply {
                        put("monthKey", month.monthKey)
                        put("year", month.year)
                        put("monthZeroBased", month.monthZeroBased)
                        put("dailyWageDzd", month.dailyWageDzd)
                        put("createdAtMillis", month.createdAtMillis)
                        put("updatedAtMillis", month.updatedAtMillis)
                    }
                )
            }
            put("months", monthsArray)

            val daysArray = JSONArray()
            payload.workDays.forEach { day ->
                daysArray.put(
                    JSONObject().apply {
                        put("dateKey", day.dateKey)
                        put("monthKey", day.monthKey)
                        put("dayOfMonth", day.dayOfMonth)
                        put("status", day.status)
                        put("recordedAtMillis", day.recordedAtMillis)
                        put("note", day.note)
                    }
                )
            }
            put("workDays", daysArray)
        }
        return root.toString(2)
    }

    fun decodeFromJson(jsonString: String): Result<BackupPayload> = runCatching {
        val root = JSONObject(jsonString)
        val version = root.optInt("version", 1)
        val app = root.optString("app", "SIRAJ DZ")
        val exportedAtMillis = root.optLong("exportedAtMillis", System.currentTimeMillis())
        val languageCode = root.optString("languageCode", "ar")
        val lastDailyWageDzd = root.optLong("lastDailyWageDzd", 0L).coerceAtLeast(0L)

        val months = mutableListOf<MonthRecord>()
        val monthsArray = root.optJSONArray("months") ?: JSONArray()
        for (i in 0 until monthsArray.length()) {
            val obj = monthsArray.getJSONObject(i)
            val key = obj.getString("monthKey")
            months.add(
                MonthRecord(
                    monthKey = key,
                    year = obj.getInt("year"),
                    monthZeroBased = obj.getInt("monthZeroBased"),
                    dailyWageDzd = obj.optLong("dailyWageDzd", 0L).coerceAtLeast(0L),
                    createdAtMillis = obj.optLong("createdAtMillis", System.currentTimeMillis()),
                    updatedAtMillis = obj.optLong("updatedAtMillis", System.currentTimeMillis())
                )
            )
        }

        val days = mutableListOf<WorkDayRecord>()
        val daysArray = root.optJSONArray("workDays") ?: JSONArray()
        for (i in 0 until daysArray.length()) {
            val obj = daysArray.getJSONObject(i)
            val rawStatus = obj.optString("status", DayStatus.WORKED.name)
            days.add(
                WorkDayRecord(
                    dateKey = obj.getString("dateKey"),
                    monthKey = obj.getString("monthKey"),
                    dayOfMonth = obj.getInt("dayOfMonth"),
                    status = DayStatus.fromRaw(rawStatus).name,
                    recordedAtMillis = obj.optLong("recordedAtMillis", System.currentTimeMillis()),
                    note = obj.optString("note", "").take(200)
                )
            )
        }

        BackupPayload(
            version = version,
            app = app,
            exportedAtMillis = exportedAtMillis,
            languageCode = if (languageCode == "en") "en" else "ar",
            lastDailyWageDzd = lastDailyWageDzd,
            months = months,
            workDays = days
        )
    }

    fun buildCsvReport(
        months: List<MonthRecord>,
        workDays: List<WorkDayRecord>,
        isArabic: Boolean
    ): String {
        val sb = StringBuilder()
        if (isArabic) {
            sb.appendLine("الشهر,اليوم,التاريخ,الحالة,الأجر اليومي (دج),وقت التسجيل,ملاحظة")
        } else {
            sb.appendLine("Month,Day,Date,Status,Daily Wage (DZD),Recorded At,Note")
        }

        val wageByMonth = months.associate { it.monthKey to it.dailyWageDzd }
        workDays.sortedBy { it.dateKey }.forEach { day ->
            val wage = wageByMonth[day.monthKey] ?: 0L
            val statusLabel = when (day.resolvedStatus()) {
                DayStatus.WORKED -> if (isArabic) "عمل" else "WORKED"
                DayStatus.OFF -> if (isArabic) "عطلة/عدم عمل" else "OFF"
            }
            val safeNote = day.note.replace("\"", "\"\"")
            val timestamp = WageCalculator.formatTimestamp(day.recordedAtMillis)
            sb.appendLine(
                "${day.monthKey},${day.dayOfMonth},${day.dateKey},$statusLabel,$wage,\"$timestamp\",\"$safeNote\""
            )
        }
        return sb.toString()
    }

    fun buildEmailSubject(summary: MonthSummary, isArabic: Boolean): String {
        val monthTitle = WageCalculator.formatMonthTitle(summary.year, summary.monthZeroBased, isArabic)
        return if (isArabic) {
            "تقرير العمل والأجر - $monthTitle | SIRAJ DZ"
        } else {
            "Work & Wage Report - $monthTitle | SIRAJ DZ"
        }
    }

    fun buildShareReportText(
        monthSummary: MonthSummary,
        monthDays: List<WorkDayRecord>,
        allTimeSummary: AllTimeSummary,
        isArabic: Boolean
    ): String {
        val monthTitle = WageCalculator.formatMonthTitle(monthSummary.year, monthSummary.monthZeroBased, isArabic)
        val sb = StringBuilder()

        if (isArabic) {
            sb.appendLine("SIRAJ DZ – تقرير أيام العمل والأجر (DZD)")
            sb.appendLine("━━━━━━━━━━━━━━━━━━━━")
            sb.appendLine("الشهر: $monthTitle")
            sb.appendLine("الأجر اليومي: ${WageCalculator.formatDzd(monthSummary.dailyWageDzd, true)}")
            sb.appendLine("عدد أيام العمل (✓): ${monthSummary.workedDays}")
            sb.appendLine("عدد أيام عدم العمل (✕): ${monthSummary.offDays}")
            sb.appendLine("إجمالي أجر الشهر: ${WageCalculator.formatDzd(monthSummary.totalWageDzd, true)}")
            sb.appendLine("(${monthSummary.workedDays} × ${WageCalculator.formatPlainNumber(monthSummary.dailyWageDzd)} = ${WageCalculator.formatPlainNumber(monthSummary.totalWageDzd)} دج)")
            sb.appendLine()
            sb.appendLine("إجمالي أيام العمل منذ البداية: ${allTimeSummary.totalWorkedDays} يوم")
            sb.appendLine("إجمالي الأجور المسجلة: ${WageCalculator.formatDzd(allTimeSummary.totalEarningsDzd, true)}")
            if (monthDays.isNotEmpty()) {
                sb.appendLine()
                sb.appendLine("تفاصيل الأيام:")
                monthDays.sortedBy { it.dayOfMonth }.forEach { day ->
                    val symbol = if (day.resolvedStatus() == DayStatus.WORKED) "✓ عمل" else "✕ عدم عمل"
                    val time = WageCalculator.formatTimestamp(day.recordedAtMillis)
                    val noteSuffix = if (day.note.isNotBlank()) " - ${day.note}" else ""
                    sb.appendLine("${day.dateKey} : $symbol ($time)$noteSuffix")
                }
            }
        } else {
            sb.appendLine("SIRAJ DZ – Work Days & Wage Report (DZD)")
            sb.appendLine("━━━━━━━━━━━━━━━━━━━━")
            sb.appendLine("Month: $monthTitle")
            sb.appendLine("Daily Wage: ${WageCalculator.formatDzd(monthSummary.dailyWageDzd, false)}")
            sb.appendLine("Worked Days (✓): ${monthSummary.workedDays}")
            sb.appendLine("Non-Work Days (✕): ${monthSummary.offDays}")
            sb.appendLine("Total Monthly Wage: ${WageCalculator.formatDzd(monthSummary.totalWageDzd, false)}")
            sb.appendLine("(${monthSummary.workedDays} × ${WageCalculator.formatPlainNumber(monthSummary.dailyWageDzd)} = ${WageCalculator.formatPlainNumber(monthSummary.totalWageDzd)} DZD)")
            sb.appendLine()
            sb.appendLine("Total Worked Days (All-Time): ${allTimeSummary.totalWorkedDays}")
            sb.appendLine("Total Recorded Earnings: ${WageCalculator.formatDzd(allTimeSummary.totalEarningsDzd, false)}")
            if (monthDays.isNotEmpty()) {
                sb.appendLine()
                sb.appendLine("Daily Log:")
                monthDays.sortedBy { it.dayOfMonth }.forEach { day ->
                    val symbol = if (day.resolvedStatus() == DayStatus.WORKED) "✓ Worked" else "✕ Off"
                    val time = WageCalculator.formatTimestamp(day.recordedAtMillis)
                    val noteSuffix = if (day.note.isNotBlank()) " - ${day.note}" else ""
                    sb.appendLine("${day.dateKey}: $symbol ($time)$noteSuffix")
                }
            }
        }
        return sb.toString()
    }
}
