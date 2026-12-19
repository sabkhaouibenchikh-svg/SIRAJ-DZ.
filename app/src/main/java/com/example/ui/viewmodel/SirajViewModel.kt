package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.local.AppSettingsEntity
import com.example.data.local.DayStatus
import com.example.data.local.MonthRecord
import com.example.data.local.WorkDayRecord
import com.example.data.repository.SirajRepository
import com.example.data.util.AllTimeSummary
import com.example.data.util.BackupManager
import com.example.data.util.MonthSummary
import com.example.data.util.WageCalculator
import com.example.ui.strings.AppLang
import com.example.ui.strings.AppStrings
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.Calendar

data class SelectedYearMonth(
    val year: Int,
    val monthZeroBased: Int
) {
    val monthKey: String
        get() = WageCalculator.formatMonthKey(year, monthZeroBased)

    fun previous(): SelectedYearMonth =
        if (monthZeroBased == 0) SelectedYearMonth(year - 1, 11)
        else SelectedYearMonth(year, monthZeroBased - 1)

    fun next(): SelectedYearMonth =
        if (monthZeroBased == 11) SelectedYearMonth(year + 1, 0)
        else SelectedYearMonth(year, monthZeroBased + 1)

    companion object {
        fun current(): SelectedYearMonth {
            val cal = Calendar.getInstance()
            return SelectedYearMonth(
                year = cal.get(Calendar.YEAR),
                monthZeroBased = cal.get(Calendar.MONTH)
            )
        }
    }
}

data class SirajUiState(
    val isReady: Boolean = false,
    val language: AppLang = AppLang.AR,
    val selectedMonth: SelectedYearMonth = SelectedYearMonth.current(),
    val currentMonthRecord: MonthRecord? = null,
    val monthDays: List<WorkDayRecord> = emptyList(),
    val allMonths: List<MonthRecord> = emptyList(),
    val allDays: List<WorkDayRecord> = emptyList(),
    val monthSummary: MonthSummary = MonthSummary(
        monthKey = SelectedYearMonth.current().monthKey,
        year = SelectedYearMonth.current().year,
        monthZeroBased = SelectedYearMonth.current().monthZeroBased,
        dailyWageDzd = 0L,
        workedDays = 0,
        offDays = 0,
        totalWageDzd = 0L
    ),
    val allTimeSummary: AllTimeSummary = AllTimeSummary(
        totalWorkedDays = 0,
        totalOffDays = 0,
        totalEarningsDzd = 0L,
        totalMonthsCount = 0,
        monthlySummaries = emptyList()
    ),
    val lastBackupAtMillis: Long = 0L,
    val lastDailyWageDzd: Long = 0L,
    val lastActionDayDateKey: String? = null,
    val lastActionStatus: DayStatus? = null,
    val lastActionTimestampMillis: Long = 0L
)

private data class LastActionInfo(
    val dateKey: String? = null,
    val status: DayStatus? = null,
    val timestampMillis: Long = 0L
)

@OptIn(ExperimentalCoroutinesApi::class)
class SirajViewModel(
    private val repository: SirajRepository
) : ViewModel() {

    private val _selectedMonth = MutableStateFlow(SelectedYearMonth.current())
    val selectedMonth: StateFlow<SelectedYearMonth> = _selectedMonth.asStateFlow()

    private val _lastAction = MutableStateFlow(LastActionInfo())

    private val _snackbarEvents = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val snackbarEvents: SharedFlow<String> = _snackbarEvents.asSharedFlow()

    init {
        viewModelScope.launch {
            val current = _selectedMonth.value
            repository.ensureMonthExists(current.year, current.monthZeroBased)
        }
    }

    private val monthScopedFlow = _selectedMonth.flatMapLatest { ym ->
        combine(
            repository.observeMonth(ym.monthKey),
            repository.observeDaysForMonth(ym.monthKey)
        ) { monthRecord, days ->
            Triple(ym, monthRecord, days)
        }
    }

    val uiState: StateFlow<SirajUiState> = combine(
        monthScopedFlow,
        repository.observeAllMonths(),
        repository.observeAllDays(),
        repository.observeSettings(),
        _lastAction
    ) { (ym, monthRecord, days), allMonths, allDays, settings, lastAction ->
        val resolvedSettings = settings ?: AppSettingsEntity()
        val lang = AppLang.fromCode(resolvedSettings.languageCode)
        val effectiveWage = monthRecord?.dailyWageDzd ?: resolvedSettings.lastDailyWageDzd

        val monthSummary = WageCalculator.calculateMonthSummary(
            monthKey = ym.monthKey,
            year = ym.year,
            monthZeroBased = ym.monthZeroBased,
            dailyWageDzd = effectiveWage,
            days = days
        )
        val allTimeSummary = WageCalculator.calculateAllTimeSummary(
            months = allMonths,
            allDays = allDays
        )

        val latestDay = if (lastAction.timestampMillis > 0L) {
            lastAction
        } else {
            val newest = allDays.maxByOrNull { it.recordedAtMillis }
            if (newest != null) {
                LastActionInfo(newest.dateKey, newest.resolvedStatus(), newest.recordedAtMillis)
            } else {
                LastActionInfo()
            }
        }

        SirajUiState(
            isReady = true,
            language = lang,
            selectedMonth = ym,
            currentMonthRecord = monthRecord,
            monthDays = days,
            allMonths = allMonths,
            allDays = allDays,
            monthSummary = monthSummary,
            allTimeSummary = allTimeSummary,
            lastBackupAtMillis = resolvedSettings.lastBackupAtMillis,
            lastDailyWageDzd = resolvedSettings.lastDailyWageDzd,
            lastActionDayDateKey = latestDay.dateKey,
            lastActionStatus = latestDay.status,
            lastActionTimestampMillis = latestDay.timestampMillis
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000L),
        initialValue = SirajUiState(isReady = false)
    )

    fun selectPreviousMonth() {
        val nextYm = _selectedMonth.value.previous()
        _selectedMonth.value = nextYm
        viewModelScope.launch {
            repository.ensureMonthExists(nextYm.year, nextYm.monthZeroBased)
        }
    }

    fun selectNextMonth() {
        val nextYm = _selectedMonth.value.next()
        _selectedMonth.value = nextYm
        viewModelScope.launch {
            repository.ensureMonthExists(nextYm.year, nextYm.monthZeroBased)
        }
    }

    fun openMonth(year: Int, monthZeroBased: Int) {
        val target = SelectedYearMonth(year, monthZeroBased)
        _selectedMonth.value = target
        viewModelScope.launch {
            repository.ensureMonthExists(year, monthZeroBased)
        }
    }

    fun createNewMonth(year: Int, monthZeroBased: Int, dailyWageDzd: Long) {
        viewModelScope.launch {
            repository.createOrOpenMonth(year, monthZeroBased, dailyWageDzd)
            _selectedMonth.value = SelectedYearMonth(year, monthZeroBased)
            val s = AppStrings.forLang(uiState.value.language)
            val title = WageCalculator.formatMonthTitle(year, monthZeroBased, s.lang == AppLang.AR)
            _snackbarEvents.tryEmit(s.monthCreatedMsg(title))
        }
    }

    fun updateDailyWage(dailyWageDzd: Long) {
        val ym = _selectedMonth.value
        viewModelScope.launch {
            repository.updateDailyWageForMonth(ym.year, ym.monthZeroBased, dailyWageDzd)
            val s = AppStrings.forLang(uiState.value.language)
            val formatted = WageCalculator.formatDzd(dailyWageDzd, s.lang == AppLang.AR)
            _snackbarEvents.tryEmit(s.wageUpdatedMsg(formatted))
        }
    }

    fun onDayTapped(dayOfMonth: Int) {
        val ym = _selectedMonth.value
        val dateKey = WageCalculator.formatDateKey(ym.year, ym.monthZeroBased, dayOfMonth)
        viewModelScope.launch {
            val (newStatus, timestamp) = repository.toggleDayStatus(ym.year, ym.monthZeroBased, dayOfMonth)
            _lastAction.value = LastActionInfo(dateKey, newStatus, timestamp)
        }
    }

    fun setDayDetails(dayOfMonth: Int, status: DayStatus?, note: String) {
        val ym = _selectedMonth.value
        val dateKey = WageCalculator.formatDateKey(ym.year, ym.monthZeroBased, dayOfMonth)
        viewModelScope.launch {
            repository.setDayStatus(ym.year, ym.monthZeroBased, dayOfMonth, status, note)
            val now = System.currentTimeMillis()
            _lastAction.value = LastActionInfo(dateKey, status, now)
            val s = AppStrings.forLang(uiState.value.language)
            if (status == null) {
                _snackbarEvents.tryEmit(s.dayClearedMsg(dateKey))
            } else {
                val label = if (status == DayStatus.WORKED) s.statusWorked else s.statusOff
                _snackbarEvents.tryEmit(s.daySavedMsg(dateKey, label))
            }
        }
    }

    fun toggleLanguage() {
        val next = if (uiState.value.language == AppLang.AR) "en" else "ar"
        setLanguage(next)
    }

    fun setLanguage(languageCode: String) {
        viewModelScope.launch {
            repository.updateLanguage(languageCode)
        }
    }

    suspend fun generateJsonBackup(): String {
        val payload = repository.buildBackupPayload()
        return BackupManager.encodeToJson(payload)
    }

    suspend fun generateCsvReport(): String {
        val state = uiState.value
        return BackupManager.buildCsvReport(
            months = state.allMonths,
            workDays = state.allDays,
            isArabic = state.language == AppLang.AR
        )
    }

    fun markBackupSaved() {
        viewModelScope.launch {
            repository.markBackupSaved()
            val s = AppStrings.forLang(uiState.value.language)
            _snackbarEvents.tryEmit(s.backupSavedSuccess)
        }
    }

    fun notifyMessage(msg: String) {
        _snackbarEvents.tryEmit(msg)
    }

    fun restoreFromJson(jsonString: String) {
        viewModelScope.launch {
            val s = AppStrings.forLang(uiState.value.language)
            val result = BackupManager.decodeFromJson(jsonString)
            result.fold(
                onSuccess = { payload ->
                    repository.restoreBackupPayload(payload)
                    _snackbarEvents.tryEmit(
                        s.backupRestoreSuccess(payload.months.size, payload.workDays.size)
                    )
                },
                onFailure = {
                    _snackbarEvents.tryEmit(s.backupRestoreFailed)
                }
            )
        }
    }

    fun buildShareReportText(): String {
        val state = uiState.value
        return BackupManager.buildShareReportText(
            monthSummary = state.monthSummary,
            monthDays = state.monthDays,
            allTimeSummary = state.allTimeSummary,
            isArabic = state.language == AppLang.AR
        )
    }

    fun buildEmailSubject(): String {
        val state = uiState.value
        return BackupManager.buildEmailSubject(
            summary = state.monthSummary,
            isArabic = state.language == AppLang.AR
        )
    }
}
