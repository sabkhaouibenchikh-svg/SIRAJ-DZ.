package com.example

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.CloudUpload
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CloudUpload
import androidx.compose.material.icons.rounded.FolderOpen
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.data.local.SirajDatabase
import com.example.data.repository.SirajRepository
import com.example.ui.screens.BackupScreen
import com.example.ui.screens.CalendarHomeScreen
import com.example.ui.screens.MonthsArchiveScreen
import com.example.ui.screens.StatsScreen
import com.example.ui.strings.AppLang
import com.example.ui.strings.AppStrings
import com.example.ui.theme.WaqtiRatibiTheme
import com.example.ui.viewmodel.SirajViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

const val ROUTE_CALENDAR = "calendar"
const val ROUTE_STATS = "stats"
const val ROUTE_MONTHS = "months"
const val ROUTE_BACKUP = "backup"

private data class SirajTab(
    val route: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

private val sirajTabs = listOf(
    SirajTab(
        route = ROUTE_CALENDAR,
        selectedIcon = Icons.Rounded.CalendarMonth,
        unselectedIcon = Icons.Outlined.CalendarMonth,
        testTag = "nav_calendar"
    ),
    SirajTab(
        route = ROUTE_STATS,
        selectedIcon = Icons.Rounded.BarChart,
        unselectedIcon = Icons.Outlined.BarChart,
        testTag = "nav_stats"
    ),
    SirajTab(
        route = ROUTE_MONTHS,
        selectedIcon = Icons.Rounded.FolderOpen,
        unselectedIcon = Icons.Outlined.FolderOpen,
        testTag = "nav_months"
    ),
    SirajTab(
        route = ROUTE_BACKUP,
        selectedIcon = Icons.Rounded.CloudUpload,
        unselectedIcon = Icons.Outlined.CloudUpload,
        testTag = "nav_backup"
    )
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            SirajDzApp()
        }
    }
}

@Composable
fun SirajDzApp() {
    val viewModel: SirajViewModel = viewModel(
        factory = viewModelFactory {
            initializer {
                val app = checkNotNull(this[APPLICATION_KEY])
                val db = SirajDatabase.getInstance(app)
                SirajViewModel(SirajRepository(db.sirajDao()))
            }
        }
    )

    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val strings = remember(state.language) { AppStrings.forLang(state.language) }
    val layoutDirection = if (state.language == AppLang.AR) LayoutDirection.Rtl else LayoutDirection.Ltr

    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route ?: ROUTE_CALENDAR

    LaunchedEffect(viewModel) {
        viewModel.snackbarEvents.collect { msg ->
            snackbarHostState.showSnackbar(msg)
        }
    }

    val exportJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                try {
                    val json = viewModel.generateJsonBackup()
                    withContext(Dispatchers.IO) {
                        context.contentResolver.openOutputStream(uri)?.use { stream ->
                            stream.write(json.toByteArray(Charsets.UTF_8))
                        }
                    }
                    viewModel.markBackupSaved()
                } catch (_: Exception) {
                    viewModel.notifyMessage(strings.backupSaveFailed)
                }
            }
        }
    }

    val exportCsvLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("text/csv")
    ) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                try {
                    val csv = viewModel.generateCsvReport()
                    withContext(Dispatchers.IO) {
                        context.contentResolver.openOutputStream(uri)?.use { stream ->
                            // UTF-8 BOM for proper Arabic display in Excel
                            stream.write(byteArrayOf(0xEF.toByte(), 0xBB.toByte(), 0xBF.toByte()))
                            stream.write(csv.toByteArray(Charsets.UTF_8))
                        }
                    }
                    viewModel.notifyMessage(strings.csvSavedSuccess)
                } catch (_: Exception) {
                    viewModel.notifyMessage(strings.backupSaveFailed)
                }
            }
        }
    }

    val importJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                try {
                    val text = withContext(Dispatchers.IO) {
                        context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                            it.readText()
                        }
                    }
                    if (!text.isNullOrBlank()) {
                        viewModel.restoreFromJson(text)
                    } else {
                        viewModel.notifyMessage(strings.backupRestoreFailed)
                    }
                } catch (_: Exception) {
                    viewModel.notifyMessage(strings.backupRestoreFailed)
                }
            }
        }
    }

    fun tabLabel(route: String): String = when (route) {
        ROUTE_CALENDAR -> strings.navCalendar
        ROUTE_STATS -> strings.navStats
        ROUTE_MONTHS -> strings.navMonths
        ROUTE_BACKUP -> strings.navBackup
        else -> strings.navCalendar
    }

    fun navigateToTab(route: String) {
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    fun shareEmail() {
        val subject = viewModel.buildEmailSubject()
        val body = viewModel.buildShareReportText()
        launchEmailShare(
            context = context,
            subject = subject,
            body = body,
            chooserTitle = strings.shareEmailTitle,
            onError = { viewModel.notifyMessage(strings.noEmailAppFound) }
        )
    }

    fun shareText() {
        val body = viewModel.buildShareReportText()
        val sendIntent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, viewModel.buildEmailSubject())
            putExtra(Intent.EXTRA_TEXT, body)
        }
        context.startActivity(Intent.createChooser(sendIntent, strings.shareTextTitle))
    }

    CompositionLocalProvider(LocalLayoutDirection provides layoutDirection) {
        WaqtiRatibiTheme {
            BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                val useRail = maxWidth >= 600.dp

                Scaffold(
                    contentWindowInsets = WindowInsets.safeDrawing,
                    snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
                    bottomBar = {
                        if (!useRail) {
                            NavigationBar {
                                sirajTabs.forEach { tab ->
                                    val selected = currentRoute == tab.route
                                    val label = tabLabel(tab.route)
                                    NavigationBarItem(
                                        selected = selected,
                                        onClick = { navigateToTab(tab.route) },
                                        icon = {
                                            Icon(
                                                imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                                contentDescription = label
                                            )
                                        },
                                        label = { Text(label) },
                                        modifier = Modifier.testTag(tab.testTag)
                                    )
                                }
                            }
                        }
                    }
                ) { innerPadding ->
                    Row(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        if (useRail) {
                            NavigationRail(modifier = Modifier.fillMaxHeight()) {
                                Spacer(Modifier.height(12.dp))
                                sirajTabs.forEach { tab ->
                                    val selected = currentRoute == tab.route
                                    val label = tabLabel(tab.route)
                                    NavigationRailItem(
                                        selected = selected,
                                        onClick = { navigateToTab(tab.route) },
                                        icon = {
                                            Icon(
                                                imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                                contentDescription = label
                                            )
                                        },
                                        label = { Text(label) },
                                        modifier = Modifier.testTag(tab.testTag)
                                    )
                                }
                            }
                        }

                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                        ) {
                            if (!state.isReady) {
                                Box(
                                    modifier = Modifier.fillMaxSize(),
                                    contentAlignment = Alignment.Center
                                ) {
                                    CircularProgressIndicator()
                                }
                            } else {
                                NavHost(
                                    navController = navController,
                                    startDestination = ROUTE_CALENDAR
                                ) {
                                    composable(ROUTE_CALENDAR) {
                                        CalendarHomeScreen(
                                            state = state,
                                            strings = strings,
                                            onPreviousMonth = viewModel::selectPreviousMonth,
                                            onNextMonth = viewModel::selectNextMonth,
                                            onDayTapped = viewModel::onDayTapped,
                                            onSaveDayDetails = viewModel::setDayDetails,
                                            onUpdateDailyWage = viewModel::updateDailyWage,
                                            onToggleLanguage = viewModel::toggleLanguage,
                                            onQuickShareEmail = ::shareEmail
                                        )
                                    }

                                    composable(ROUTE_STATS) {
                                        StatsScreen(
                                            state = state,
                                            strings = strings
                                        )
                                    }

                                    composable(ROUTE_MONTHS) {
                                        MonthsArchiveScreen(
                                            state = state,
                                            strings = strings,
                                            onOpenMonth = { y, m ->
                                                viewModel.openMonth(y, m)
                                                navigateToTab(ROUTE_CALENDAR)
                                            },
                                            onCreateNewMonth = { y, m, wage ->
                                                viewModel.createNewMonth(y, m, wage)
                                                navigateToTab(ROUTE_CALENDAR)
                                            }
                                        )
                                    }

                                    composable(ROUTE_BACKUP) {
                                        BackupScreen(
                                            state = state,
                                            strings = strings,
                                            onExportJson = {
                                                exportJsonLauncher.launch("siraj_dz_backup_${state.selectedMonth.monthKey}.json")
                                            },
                                            onImportJson = {
                                                importJsonLauncher.launch(arrayOf("application/json", "text/plain"))
                                            },
                                            onExportCsv = {
                                                exportCsvLauncher.launch("siraj_dz_report_${state.selectedMonth.monthKey}.csv")
                                            },
                                            onShareEmail = ::shareEmail,
                                            onShareText = ::shareText,
                                            onSelectLanguage = viewModel::setLanguage
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun launchEmailShare(
    context: Context,
    subject: String,
    body: String,
    chooserTitle: String,
    onError: () -> Unit
) {
    try {
        val mailtoIntent = Intent(Intent.ACTION_SENDTO).apply {
            data = Uri.parse("mailto:")
            putExtra(Intent.EXTRA_SUBJECT, subject)
            putExtra(Intent.EXTRA_TEXT, body)
        }
        val chooser = Intent.createChooser(mailtoIntent, chooserTitle)
        context.startActivity(chooser)
    } catch (_: Exception) {
        try {
            val fallback = Intent(Intent.ACTION_SEND).apply {
                type = "message/rfc822"
                putExtra(Intent.EXTRA_SUBJECT, subject)
                putExtra(Intent.EXTRA_TEXT, body)
            }
            context.startActivity(Intent.createChooser(fallback, chooserTitle))
        } catch (_: Exception) {
            onError()
        }
    }
}
