package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface SirajDao {

    // Months
    @Query("SELECT * FROM months ORDER BY year DESC, monthZeroBased DESC")
    fun observeAllMonths(): Flow<List<MonthRecord>>

    @Query("SELECT * FROM months WHERE monthKey = :monthKey LIMIT 1")
    fun observeMonth(monthKey: String): Flow<MonthRecord?>

    @Query("SELECT * FROM months WHERE monthKey = :monthKey LIMIT 1")
    suspend fun getMonthOnce(monthKey: String): MonthRecord?

    @Query("SELECT * FROM months ORDER BY year DESC, monthZeroBased DESC")
    suspend fun getAllMonthsOnce(): List<MonthRecord>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMonth(month: MonthRecord)

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertMonthIfMissing(month: MonthRecord)

    @Query("UPDATE months SET dailyWageDzd = :dailyWageDzd, updatedAtMillis = :updatedAt WHERE monthKey = :monthKey")
    suspend fun updateMonthWage(monthKey: String, dailyWageDzd: Long, updatedAt: Long)

    // Work Days
    @Query("SELECT * FROM work_days WHERE monthKey = :monthKey ORDER BY dayOfMonth ASC")
    fun observeDaysForMonth(monthKey: String): Flow<List<WorkDayRecord>>

    @Query("SELECT * FROM work_days ORDER BY dateKey DESC")
    fun observeAllDays(): Flow<List<WorkDayRecord>>

    @Query("SELECT * FROM work_days ORDER BY dateKey DESC")
    suspend fun getAllDaysOnce(): List<WorkDayRecord>

    @Query("SELECT * FROM work_days WHERE dateKey = :dateKey LIMIT 1")
    suspend fun getDayOnce(dateKey: String): WorkDayRecord?

    @Query("SELECT COUNT(*) FROM work_days WHERE status = 'WORKED'")
    fun observeTotalWorkedDaysAllTime(): Flow<Int>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDay(day: WorkDayRecord)

    @Query("DELETE FROM work_days WHERE dateKey = :dateKey")
    suspend fun deleteDay(dateKey: String)

    // App Settings
    @Query("SELECT * FROM app_settings WHERE id = 1 LIMIT 1")
    fun observeSettings(): Flow<AppSettingsEntity?>

    @Query("SELECT * FROM app_settings WHERE id = 1 LIMIT 1")
    suspend fun getSettingsOnce(): AppSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSettings(settings: AppSettingsEntity)

    // Backup restore helpers
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMonths(months: List<MonthRecord>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDays(days: List<WorkDayRecord>)
}
