package com.example.ui.screens

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.OfflinePin
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WorkHistory
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.local.DayStatus
import com.example.data.local.WorkDayRecord
import com.example.data.util.WageCalculator
import com.example.ui.components.DailyWageDialog
import com.example.ui.components.DayEditorSheet
import com.example.ui.strings.AppLang
import com.example.ui.strings.SirajStrings
import com.example.ui.theme.BrassSecondary
import com.example.ui.theme.EmeraldDark
import com.example.ui.theme.EmeraldPrimary
import com.example.ui.theme.StatusAbsent
import com.example.ui.theme.StatusWorked
import com.example.ui.viewmodel.SirajUiState
import java.util.Calendar

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CalendarHomeScreen(
    state: SirajUiState,
    strings: SirajStrings,
    onPreviousMonth: () -> Unit,
    onNextMonth: () -> Unit,
    onDayTapped: (Int) -> Unit,
    onSaveDayDetails: (Int, DayStatus?, String) -> Unit,
    onUpdateDailyWage: (Long) -> Unit,
    onToggleLanguage: () -> Unit,
    onQuickShareEmail: () -> Unit,
    modifier: Modifier = Modifier
) {
    val isArabic = strings.lang == AppLang.AR
    val haptics = LocalHapticFeedback.current
    var showWageDialog by remember { mutableStateOf(false) }
    var editingDayNumber by remember { mutableStateOf<Int?>(null) }

    val ym = state.selectedMonth
    val summary = state.monthSummary
    val monthTitle = WageCalculator.formatMonthTitle(ym.year, ym.monthZeroBased, isArabic)

    val todayCal = remember { Calendar.getInstance() }
    val todayYear = todayCal.get(Calendar.YEAR)
    val todayMonth = todayCal.get(Calendar.MONTH)
    val todayDay = todayCal.get(Calendar.DAY_OF_MONTH)
    val isViewingCurrentMonth = ym.year == todayYear && ym.monthZeroBased == todayMonth
    val todayFormatted = WageCalculator.formatDateKey(todayYear, todayMonth, todayDay)

    val monthCal = remember(ym) {
        Calendar.getInstance().apply {
            set(Calendar.YEAR, ym.year)
            set(Calendar.MONTH, ym.monthZeroBased)
            set(Calendar.DAY_OF_MONTH, 1)
        }
    }
    val daysInMonth = remember(ym) { monthCal.getActualMaximum(Calendar.DAY_OF_MONTH) }
    val firstDayOffset = remember(ym) {
        when (monthCal.get(Calendar.DAY_OF_WEEK)) {
            Calendar.SUNDAY -> 0
            Calendar.MONDAY -> 1
            Calendar.TUESDAY -> 2
            Calendar.WEDNESDAY -> 3
            Calendar.THURSDAY -> 4
            Calendar.FRIDAY -> 5
            Calendar.SATURDAY -> 6
            else -> 0
        }
    }
    val recordsByDay = remember(state.monthDays) {
        state.monthDays.associateBy { it.dayOfMonth }
    }

    Box(
        modifier = modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 760.dp)
                .fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Branded Header
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = strings.appName,
                                style = MaterialTheme.typography.headlineMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Spacer(Modifier.width(8.dp))
                            Surface(
                                shape = RoundedCornerShape(50),
                                color = MaterialTheme.colorScheme.primaryContainer
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.OfflinePin,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text(
                                        text = strings.offlineBadge,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                        Text(
                            text = "${strings.todayBadge}: $todayFormatted",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        FilledTonalIconButton(
                            onClick = onQuickShareEmail,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("quick_email_share_button")
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Email,
                                contentDescription = strings.shareEmailTitle
                            )
                        }
                        Surface(
                            onClick = onToggleLanguage,
                            shape = RoundedCornerShape(12.dp),
                            color = MaterialTheme.colorScheme.secondaryContainer,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .height(40.dp)
                                .testTag("language_toggle_button")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Language,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onSecondaryContainer,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = strings.switchLangLabel,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = MaterialTheme.colorScheme.onSecondaryContainer,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }

            // Monthly Wage Hero Card
            item {
                Card(
                    shape = RoundedCornerShape(24.dp),
                    elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                Brush.linearGradient(colors = listOf(EmeraldPrimary, EmeraldDark))
                            )
                            .padding(18.dp)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = strings.monthlyTotalTitle,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = Color.White.copy(alpha = 0.9f)
                                )
                                Surface(
                                    onClick = { showWageDialog = true },
                                    shape = RoundedCornerShape(50),
                                    color = Color.White.copy(alpha = 0.18f),
                                    modifier = Modifier.testTag("edit_daily_wage_button")
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.Edit,
                                            contentDescription = strings.editWageButton,
                                            tint = Color(0xFFFFE5B4),
                                            modifier = Modifier.size(15.dp)
                                        )
                                        Spacer(Modifier.width(6.dp))
                                        Text(
                                            text = if (summary.dailyWageDzd > 0L) {
                                                "${strings.dailyWageTitle}: ${WageCalculator.formatDzd(summary.dailyWageDzd, isArabic)}"
                                            } else {
                                                strings.setWagePrompt
                                            },
                                            style = MaterialTheme.typography.labelMedium,
                                            color = Color.White,
                                            fontWeight = FontWeight.SemiBold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }

                            Text(
                                text = WageCalculator.formatDzd(summary.totalWageDzd, isArabic),
                                style = MaterialTheme.typography.displayLarge,
                                color = Color.White,
                                modifier = Modifier.testTag("monthly_total_wage_text")
                            )

                            Text(
                                text = strings.formulaLabel(
                                    summary.workedDays,
                                    summary.dailyWageDzd,
                                    summary.totalWageDzd
                                ),
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color(0xFFFFE5B4),
                                fontWeight = FontWeight.Medium
                            )

                            // Quick Daily Wage Preset Pills
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                WageCalculator.PRESET_WAGES_DZD.forEach { preset ->
                                    val selected = summary.dailyWageDzd == preset
                                    Surface(
                                        onClick = { onUpdateDailyWage(preset) },
                                        shape = RoundedCornerShape(10.dp),
                                        color = if (selected) BrassSecondary else Color.White.copy(alpha = 0.14f),
                                        modifier = Modifier.testTag("quick_wage_$preset")
                                    ) {
                                        Text(
                                            text = WageCalculator.formatDzd(preset, isArabic),
                                            style = MaterialTheme.typography.labelMedium,
                                            color = Color.White,
                                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Real Interactive Monthly Calendar Card
            item {
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = MaterialTheme.colorScheme.surface,
                    tonalElevation = 1.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        // Month Navigation Row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            IconButton(
                                onClick = onPreviousMonth,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("previous_month_button")
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
                                    contentDescription = strings.previousMonth,
                                    tint = MaterialTheme.colorScheme.primary
                                )
                            }

                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = monthTitle,
                                    style = MaterialTheme.typography.titleLarge,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.testTag("current_month_title")
                                )
                                if (isViewingCurrentMonth) {
                                    Text(
                                        text = "${strings.todayBadge}: $todayDay",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.secondary,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }

                            IconButton(
                                onClick = onNextMonth,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("next_month_button")
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowRight,
                                    contentDescription = strings.nextMonth,
                                    tint = MaterialTheme.colorScheme.primary
                                )
                            }
                        }

                        Spacer(Modifier.height(8.dp))

                        // Weekday Headers (Fri & Sat accented for Algeria)
                        Row(modifier = Modifier.fillMaxWidth()) {
                            strings.weekDayHeaders.forEachIndexed { idx, header ->
                                val isDzWeekend = idx == 5 || idx == 6
                                Text(
                                    text = header,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (isDzWeekend) BrassSecondary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    fontWeight = FontWeight.Bold,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier
                                        .weight(1f)
                                        .padding(vertical = 4.dp)
                                )
                            }
                        }

                        Spacer(Modifier.height(6.dp))

                        // 7-Column Calendar Grid
                        val totalCells = firstDayOffset + daysInMonth
                        val rows = (totalCells + 6) / 7
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            for (rowIndex in 0 until rows) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    for (colIndex in 0 until 7) {
                                        val cellIndex = rowIndex * 7 + colIndex
                                        val dayNum = cellIndex - firstDayOffset + 1
                                        if (dayNum in 1..daysInMonth) {
                                            val record = recordsByDay[dayNum]
                                            val isToday = isViewingCurrentMonth && dayNum == todayDay
                                            val isDzWeekend = colIndex == 5 || colIndex == 6
                                            SirajDayTile(
                                                dayNumber = dayNum,
                                                record = record,
                                                isToday = isToday,
                                                isWeekend = isDzWeekend,
                                                onTap = {
                                                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                                    onDayTapped(dayNum)
                                                },
                                                onLongPress = {
                                                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                                    editingDayNumber = dayNum
                                                },
                                                modifier = Modifier.weight(1f)
                                            )
                                        } else {
                                            Spacer(Modifier.weight(1f))
                                        }
                                    }
                                }
                            }
                        }

                        Spacer(Modifier.height(10.dp))

                        // Tap instructions legend
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f))
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            verticalArrangement = Arrangement.spacedBy(2.dp)
                        ) {
                            Text(
                                text = strings.tapInstruction,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurface,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Text(
                                text = strings.longPressInstruction,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                }
            }

            // Live Timestamp Confirmation Bar
            if (state.lastActionTimestampMillis > 0L && state.lastActionDayDateKey != null) {
                item {
                    val statusTint = when (state.lastActionStatus) {
                        DayStatus.WORKED -> StatusWorked
                        DayStatus.OFF -> StatusAbsent
                        null -> MaterialTheme.colorScheme.onSurfaceVariant
                    }
                    val statusText = when (state.lastActionStatus) {
                        DayStatus.WORKED -> "✓ ${strings.statusWorked}"
                        DayStatus.OFF -> "✕ ${strings.statusOff}"
                        null -> strings.statusUnmarked
                    }
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = statusTint.copy(alpha = 0.1f),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("last_recorded_banner")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Schedule,
                                contentDescription = null,
                                tint = statusTint,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${strings.lastRecordedLabel}: ${state.lastActionDayDateKey} ($statusText)",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = statusTint
                                )
                                Text(
                                    text = WageCalculator.formatTimestamp(state.lastActionTimestampMillis),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }

            // Compact Live Stats Grid
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    CompactStatCard(
                        label = strings.workedDaysLabel,
                        value = summary.workedDays.toString(),
                        accent = StatusWorked,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("stat_worked_days_card")
                    )
                    CompactStatCard(
                        label = strings.offDaysLabel,
                        value = summary.offDays.toString(),
                        accent = StatusAbsent,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("stat_off_days_card")
                    )
                }
            }

            item {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.65f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.weight(1f)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(40.dp)
                                    .clip(CircleShape)
                                    .background(BrassSecondary.copy(alpha = 0.2f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.WorkHistory,
                                    contentDescription = null,
                                    tint = BrassSecondary,
                                    modifier = Modifier.size(22.dp)
                                )
                            }
                            Spacer(Modifier.width(12.dp))
                            Column {
                                Text(
                                    text = strings.allTimeWorkedDaysLabel,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onSecondaryContainer
                                )
                                Text(
                                    text = "${strings.allTimeEarningsLabel}: ${WageCalculator.formatDzd(state.allTimeSummary.totalEarningsDzd, isArabic)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSecondaryContainer.copy(alpha = 0.8f)
                                )
                            }
                        }
                        Text(
                            text = state.allTimeSummary.totalWorkedDays.toString(),
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSecondaryContainer,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.testTag("stat_all_time_worked_days")
                        )
                    }
                }
            }

            item { Spacer(Modifier.height(8.dp)) }
        }
    }

    if (showWageDialog) {
        DailyWageDialog(
            currentWageDzd = summary.dailyWageDzd,
            monthTitle = monthTitle,
            strings = strings,
            onDismiss = { showWageDialog = false },
            onConfirm = { newWage ->
                onUpdateDailyWage(newWage)
                showWageDialog = false
            }
        )
    }

    val editingDay = editingDayNumber
    if (editingDay != null) {
        val dateKey = WageCalculator.formatDateKey(ym.year, ym.monthZeroBased, editingDay)
        DayEditorSheet(
            dateKey = dateKey,
            existingRecord = recordsByDay[editingDay],
            strings = strings,
            onDismiss = { editingDayNumber = null },
            onSave = { status, note ->
                onSaveDayDetails(editingDay, status, note)
                editingDayNumber = null
            }
        )
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun SirajDayTile(
    dayNumber: Int,
    record: WorkDayRecord?,
    isToday: Boolean,
    isWeekend: Boolean,
    onTap: () -> Unit,
    onLongPress: () -> Unit,
    modifier: Modifier = Modifier
) {
    val status = record?.resolvedStatus()
    val bgColor = when (status) {
        DayStatus.WORKED -> StatusWorked
        DayStatus.OFF -> StatusAbsent.copy(alpha = 0.16f)
        null -> if (isWeekend) MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.35f)
        else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)
    }

    val textColor = when (status) {
        DayStatus.WORKED -> Color.White
        DayStatus.OFF -> StatusAbsent
        null -> MaterialTheme.colorScheme.onSurface
    }

    val borderColor = when {
        isToday -> BrassSecondary
        status == DayStatus.OFF -> StatusAbsent.copy(alpha = 0.55f)
        else -> Color.Transparent
    }
    val borderWidth = if (isToday) 2.2.dp else if (status == DayStatus.OFF) 1.2.dp else 0.dp

    Box(
        modifier = modifier
            .aspectRatio(0.92f)
            .clip(RoundedCornerShape(13.dp))
            .background(bgColor)
            .border(width = borderWidth, color = borderColor, shape = RoundedCornerShape(13.dp))
            .combinedClickable(
                onClick = onTap,
                onLongClick = onLongPress
            )
            .testTag("calendar_day_$dayNumber"),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = dayNumber.toString(),
                style = MaterialTheme.typography.titleSmall,
                color = textColor,
                fontWeight = if (isToday || status != null) FontWeight.Bold else FontWeight.Medium
            )
            when (status) {
                DayStatus.WORKED -> Icon(
                    imageVector = Icons.Rounded.Check,
                    contentDescription = "✓",
                    tint = Color.White,
                    modifier = Modifier.size(14.dp)
                )
                DayStatus.OFF -> Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = "✕",
                    tint = StatusAbsent,
                    modifier = Modifier.size(14.dp)
                )
                null -> if (isToday) {
                    Box(
                        modifier = Modifier
                            .size(5.dp)
                            .clip(CircleShape)
                            .background(BrassSecondary)
                    )
                } else {
                    Spacer(Modifier.height(14.dp))
                }
            }
        }
    }
}

@Composable
private fun CompactStatCard(
    label: String,
    value: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surface,
        tonalElevation = 1.dp,
        modifier = modifier
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = value,
                style = MaterialTheme.typography.headlineMedium,
                color = accent,
                fontWeight = FontWeight.Bold
            )
            Spacer(Modifier.height(2.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
        }
    }
}
