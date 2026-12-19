package com.example.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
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
fun DailyWageDialog(
    currentWageDzd: Long,
    monthTitle: String,
    strings: SirajStrings,
    onDismiss: () -> Unit,
    onConfirm: (Long) -> Unit
) {
    var wageText by remember(currentWageDzd) {
        mutableStateOf(if (currentWageDzd > 0L) currentWageDzd.toString() else "")
    }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    val isArabic = strings.lang == AppLang.AR

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(24.dp),
        title = {
            Column {
                Text(
                    text = strings.dailyWageTitle,
                    style = MaterialTheme.typography.headlineSmall
                )
                Text(
                    text = monthTitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    WageCalculator.PRESET_WAGES_DZD.forEach { preset ->
                        val selected = wageText.trim().toLongOrNull() == preset
                        FilterChip(
                            selected = selected,
                            onClick = {
                                wageText = preset.toString()
                                errorMsg = null
                            },
                            label = {
                                Text(
                                    text = WageCalculator.formatDzd(preset, isArabic),
                                    fontWeight = FontWeight.SemiBold
                                )
                            },
                            modifier = Modifier.testTag("wage_preset_$preset")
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
                    label = { Text(strings.dailyWageTitle + if (isArabic) " (دج)" else " (DZD)") },
                    placeholder = { Text("1500") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    isError = errorMsg != null,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("daily_wage_input")
                )

                if (errorMsg != null) {
                    Text(
                        text = errorMsg.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                }

                val previewWage = wageText.toLongOrNull() ?: 0L
                if (previewWage > 0L) {
                    val sampleTotal = WageCalculator.calculateTotalWage(10, previewWage)
                    Text(
                        text = if (isArabic) {
                            "مثال: 10 أيام عمل × ${WageCalculator.formatPlainNumber(previewWage)} = ${WageCalculator.formatDzd(sampleTotal, true)}"
                        } else {
                            "Example: 10 days × ${WageCalculator.formatPlainNumber(previewWage)} = ${WageCalculator.formatDzd(sampleTotal, false)}"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
                Spacer(Modifier.height(2.dp))
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val parsed = if (wageText.isBlank()) 0L else wageText.toLongOrNull()
                    if (parsed == null || parsed < 0L || parsed > 1_000_000L) {
                        errorMsg = strings.invalidWageError
                    } else {
                        onConfirm(parsed)
                    }
                },
                modifier = Modifier.testTag("save_daily_wage_button")
            ) {
                Text(strings.save)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(strings.cancel)
            }
        }
    )
}
