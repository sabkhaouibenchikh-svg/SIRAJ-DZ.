package com.example.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.util.WageCalculator
import com.example.ui.strings.AppLang
import com.example.ui.strings.SirajStrings

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CreateMonthDialog(
    defaultYear: Int,
    defaultMonthZeroBased: Int,
    defaultDailyWageDzd: Long,
    strings: SirajStrings,
    onDismiss: () -> Unit,
    onConfirm: (year: Int, monthZeroBased: Int, dailyWageDzd: Long) -> Unit
) {
    var year by remember { mutableIntStateOf(defaultYear) }
    var monthZero by remember { mutableIntStateOf(defaultMonthZeroBased) }
    var wageText by remember {
        mutableStateOf(if (defaultDailyWageDzd > 0L) defaultDailyWageDzd.toString() else "")
    }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    val isArabic = strings.lang == AppLang.AR

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(24.dp),
        title = {
            Text(
                text = strings.createNewMonthTitle,
                style = MaterialTheme.typography.headlineSmall
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        IconButton(
                            onClick = { if (year > 2020) year-- },
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(Icons.Rounded.Remove, contentDescription = "-")
                        }
                        Text(
                            text = "${strings.selectYear}: $year",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        IconButton(
                            onClick = { if (year < 2050) year++ },
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = "+")
                        }
                    }
                }

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    for (m in 0..11) {
                        val full = WageCalculator.formatMonthTitle(year, m, isArabic)
                        val shortName = full.substringBefore(" ")
                        FilterChip(
                            selected = monthZero == m,
                            onClick = { monthZero = m },
                            label = { Text(shortName, style = MaterialTheme.typography.labelMedium) }
                        )
                    }
                }

                OutlinedTextField(
                    value = wageText,
                    onValueChange = { input ->
                        if (input.all { it.isDigit() } && input.length <= 7) {
                            wageText = input
                            errorMsg = null
                        }
                    },
                    label = { Text(strings.monthStartingWage) },
                    placeholder = { Text("1500") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    isError = errorMsg != null,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("create_month_wage_input")
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    WageCalculator.PRESET_WAGES_DZD.forEach { preset ->
                        FilterChip(
                            selected = wageText.toLongOrNull() == preset,
                            onClick = {
                                wageText = preset.toString()
                                errorMsg = null
                            },
                            label = { Text(WageCalculator.formatDzd(preset, isArabic)) }
                        )
                    }
                }

                if (errorMsg != null) {
                    Text(
                        text = errorMsg.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val wage = if (wageText.isBlank()) 0L else wageText.toLongOrNull()
                    if (wage == null || wage < 0L || wage > 1_000_000L) {
                        errorMsg = strings.invalidWageError
                    } else {
                        onConfirm(year, monthZero, wage)
                    }
                },
                modifier = Modifier.testTag("confirm_create_month_button")
            ) {
                Text(strings.openMonth)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(strings.cancel)
            }
        }
    )
}
