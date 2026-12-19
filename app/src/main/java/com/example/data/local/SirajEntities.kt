package com.example.data.local

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

enum class DayStatus {
    WORKED,
    OFF;

    companion object {
        fun fromRaw(raw: String?): DayStatus =
            entries.firstOrNull { it.name == raw } ?: WORKED
    }
}

@Entity(tableName = "months")
data class MonthRecord(
    @PrimaryKey val monthKey: String,
    val year: Int,
    val monthZeroBased: Int,
    val dailyWageDzd: Long,
    val createdAtMillis: Long,
    val updatedAtMillis: Long
)

@Entity(
    tableName = "work_days",
    indices = [Index(value = ["monthKey"])]
)
data class WorkDayRecord(
    @PrimaryKey val dateKey: String,
    val monthKey: String,
    val dayOfMonth: Int,
    val status: String,
    val recordedAtMillis: Long,
    val note: String = ""
) {
    fun resolvedStatus(): DayStatus = DayStatus.fromRaw(status)
}

@Entity(tableName = "app_settings")
data class AppSettingsEntity(
    @PrimaryKey val id: Int = SINGLETON_ID,
    val languageCode: String = "ar",
    val lastDailyWageDzd: Long = 0L,
    val lastBackupAtMillis: Long = 0L
) {
    companion object {
        const val SINGLETON_ID = 1
    }
}
