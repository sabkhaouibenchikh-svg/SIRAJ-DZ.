package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        MonthRecord::class,
        WorkDayRecord::class,
        AppSettingsEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class SirajDatabase : RoomDatabase() {
    abstract fun sirajDao(): SirajDao

    companion object {
        @Volatile
        private var INSTANCE: SirajDatabase? = null

        fun getInstance(context: Context): SirajDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    SirajDatabase::class.java,
                    "siraj_dz.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
