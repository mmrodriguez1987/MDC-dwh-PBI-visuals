/*
*  Power BI Visual CLI
*
*  Copyright (c) Microsoft Corporation
*  All rights reserved.
*  MIT License
*
*  Permission is hereby granted, free of charge, to any person obtaining a copy
*  of this software and associated documentation files (the "Software"), to deal
*  in the Software without restriction, including without limitation the rights
*  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
*  copies of the Software, and to permit persons to whom the Software is
*  furnished to do so, subject to the following conditions:
*
*  The above copyright notice and this permission notice shall be included in
*  all copies or substantial portions of the Software.
*
*  THE SOFTWARE IS PROVIDED *AS IS*, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
*  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
*  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
*  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
*  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
*  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
*  THE SOFTWARE.
*/
"use strict";

import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import FormattingModel = powerbi.visuals.FormattingModel;

import { VisualFormattingSettingsModel, DateRangeType, IDateRange, SelectionMode } from "./settings";
import { DateHierarchyFormat } from "./interfaces/IDateHierarchyManager";

// Service imports
import { DateRangeCalculator } from "./services/DateRangeCalculator";
import { DateHierarchyManager } from "./services/DateHierarchyManager";
import { FilterManager } from "./services/FilterManager";
import { UIManager } from "./services/UIManager";
import { DebugLogger } from "./services/DebugLogger";


/**
 * Power BI Date Slicer Visual
 * Single Responsibility: Orchestrate the date slicer functionality
 * Dependency Inversion: Depends on abstractions (interfaces) for services
 * Open/Closed Principle: Open for extension (new services), closed for modification
 */
export class Visual implements IVisual {
    private target: HTMLElement;
    private host: powerbi.extensibility.visual.IVisualHost;
    private formattingSettings: VisualFormattingSettingsModel;
    private formattingSettingsService: FormattingSettingsService;

    // Services (Dependency Injection)
    private dateRangeCalculator: DateRangeCalculator;
    private hierarchyManager: DateHierarchyManager;
    private filterManager: FilterManager;
    private uiManager: UIManager;
    private debugLogger: DebugLogger;

    // Current state
    private currentDateRange: IDateRange | null = null;
    private isInitialized: boolean = false;
    private currentSettingsJson: string = "";
    private cachedFormattingModel: FormattingModel | null = null;
    private hasAppliedDefaultFilter: boolean = false;

    constructor(options: VisualConstructorOptions) {
        try {
            // Initialize core properties
            this.target = options.element;
            this.host = options.host;
            this.formattingSettingsService = new FormattingSettingsService();

            // Initialize formatting settings with defaults
            this.formattingSettings = new VisualFormattingSettingsModel();

            // Initialize services (Dependency Injection)
            this.debugLogger = new DebugLogger();
            this.dateRangeCalculator = new DateRangeCalculator();
            this.hierarchyManager = new DateHierarchyManager(this.debugLogger);
            this.filterManager = new FilterManager(this.debugLogger);
            this.uiManager = new UIManager(this.target, this.dateRangeCalculator, this.hierarchyManager, this.debugLogger);

            // Set up UI event handlers
            this.setupUIEventHandlers();

            this.debugLogger.logInfo("Date Slicer Visual initialized successfully");
        } catch (error) {
            console.error("Error initializing Date Slicer Visual:", error);
        }
    }

    /**
     * Update the visual with new data and settings
     * @param options Update options containing data views and settings
     */
    public update(options: VisualUpdateOptions) {
        try {
            this.debugLogger.logInfo("Visual update started");

            // Update formatting settings
            this.updateFormattingSettings(options);

            // Check if settings actually changed using JSON string comparison of values
            // This is more efficient than deep object comparison for this specific structure
            const newSettingsJson = JSON.stringify({
                selectionMode: this.formattingSettings.dateSlicer.selectionMode.value.value,
                hierarchyFormat: this.formattingSettings.dateSlicer.hierarchyFormat.value.value,
                defaultRange: this.formattingSettings.dateSlicer.defaultRange.value.value,
                debugMode: this.formattingSettings.dateSlicer.debugMode.value,
                primaryColor: this.formattingSettings.dateSlicer.primaryColor.value.value,
                secondaryColor: this.formattingSettings.dateSlicer.secondaryColor.value.value,
                fontSize: this.formattingSettings.dateSlicer.fontSize.value
            });

            const settingsChanged = this.currentSettingsJson !== newSettingsJson;

            if (settingsChanged) {
                this.currentSettingsJson = newSettingsJson;
                this.cachedFormattingModel = null; // Invalidate model cache
                this.debugLogger.logInfo("Settings changed, applying updates");
            } else {
                this.debugLogger.logInfo("Settings unchanged");
            }

            // Check for date column availability only if data views changed
            // (Optimization: could be further optimized to check only if dataView structure changed)
            this.checkDateColumnAvailability(options);

            // Initialize UI if not already done
            if (!this.isInitialized) {
                this.initializeUI();
                this.setupUIEventHandlers();
                this.isInitialized = true;
                // Force apply settings on first init
                this.applySettings();
            } else if (settingsChanged) {
                // Only apply settings to UI if they changed
                this.applySettings();
            }

            // Handle Default Range on Load
            // Check if we need to apply the default filter (only on first load, if a date column exists, and no other filters are active)
            if (!this.hasAppliedDefaultFilter) {
                // Check if date column is valid
                const hasDateColumn = options.dataViews && options.dataViews[0] && this.filterManager.hasDateColumn(options.dataViews[0]);
                
                // Check if there are existing filters (from other visuals or saved state)
                // Note: options.jsonFilters contains filters applied to this visual
                const hasExistingFilters = options.jsonFilters && options.jsonFilters.length > 0;

                if (hasDateColumn && !hasExistingFilters) {
                    this.debugLogger.logInfo("First load with date column and no existing filters: Applying Default Range.");
                    
                    // We need to apply the filter, not just update the UI
                    this.applyDefaultDateRange();
                } else if (!hasDateColumn) {
                    this.debugLogger.logWarning("First load but no date column bound: Skipping Default Range application.");
                } else {
                    this.debugLogger.logInfo("First load but filters already exist: Skipping Default Range application.");
                }
                
                this.hasAppliedDefaultFilter = true;
            }

            // Set default date range if none is set (Fall back for UI display only, do not apply filter repeatedly)
            if (!this.currentDateRange) {
                this.setDefaultDateRange();
            }

            this.debugLogger.logInfo("Visual update completed successfully");
        } catch (error) {
            this.debugLogger.logError(`Error during visual update: ${error}`);
            console.error('Visual update error:', error);
        }
    }

    /**
     * Returns properties pane formatting model content hierarchies, properties and latest formatting values
     * This method is called once every time we open properties pane or when the user edit any format property
     */
    public getFormattingModel(): FormattingModel {
        try {
            // Return cached model if available
            if (this.cachedFormattingModel) {
                return this.cachedFormattingModel;
            }

            // Ensure we have valid formatting settings
            if (!this.formattingSettings) {
                this.formattingSettings = new VisualFormattingSettingsModel();
            }

            // Set visibility conditions before building the model
            this.formattingSettings.dateSlicer.setVisibility();

            const model = this.formattingSettingsService.buildFormattingModel(this.formattingSettings);

            // Validate that the model has the expected structure
            if (!model || !model.cards || model.cards.length === 0) {
                // Create a fallback model
                const fallbackSettings = new VisualFormattingSettingsModel();
                this.cachedFormattingModel = this.formattingSettingsService.buildFormattingModel(fallbackSettings);
                return this.cachedFormattingModel;
            }

            this.cachedFormattingModel = model;
            return model;
        } catch (error) {
            this.debugLogger.logError(`Error in getFormattingModel: ${error}`);

            // Return a minimal working model
            const fallbackSettings = new VisualFormattingSettingsModel();
            return this.formattingSettingsService.buildFormattingModel(fallbackSettings);
        }
    }

    /**
     * Update formatting settings from options
     * @param options Visual update options
     */
    private updateFormattingSettings(options: VisualUpdateOptions): void {
        try {
            if (options.dataViews && options.dataViews[0]) {
                // Try FormattingSettingsService first
                try {
                    this.formattingSettings = this.formattingSettingsService.populateFormattingSettingsModel(
                        VisualFormattingSettingsModel,
                        options.dataViews[0]
                    );
                } catch (error) {
                    // Fallback: manually extract settings from dataView.metadata.objects
                    this.formattingSettings = new VisualFormattingSettingsModel();
                    const objects = options.dataViews[0].metadata?.objects;

                    if (objects && objects.dateSlicer) {
                        const settings = objects.dateSlicer;

                        // Manually populate settings from objects
                        if (settings.selectionMode && typeof settings.selectionMode === 'string') {
                            this.formattingSettings.dateSlicer.selectionMode.value = {
                                displayName: settings.selectionMode === "range" ? "Date Range" : "Date Hierarchy",
                                value: settings.selectionMode as "range" | "hierarchy"
                            };
                        }

                        if (settings.defaultRange && typeof settings.defaultRange === 'string') {
                            const rangeMap: Record<string, string> = {
                                "lastday": "Last Day",
                                "last2days": "Last 2 Days",
                                "last7days": "Last 7 Days",
                                "last30days": "Last 30 Days",
                                "last90days": "Last 90 Days",
                                "custom": "Custom"
                            };
                            this.formattingSettings.dateSlicer.defaultRange.value = {
                                displayName: rangeMap[settings.defaultRange] || "Last 7 Days",
                                value: settings.defaultRange as "lastday" | "last2days" | "last7days" | "last30days" | "last90days" | "custom"
                            };
                        }

                        if (settings.debugMode !== undefined && typeof settings.debugMode === 'boolean') {
                            this.formattingSettings.dateSlicer.debugMode.value = settings.debugMode;
                        }

                        if (settings.primaryColor && typeof settings.primaryColor === 'string') {
                            this.formattingSettings.dateSlicer.primaryColor.value = { value: settings.primaryColor };
                        }

                        if (settings.secondaryColor && typeof settings.secondaryColor === 'string') {
                            this.formattingSettings.dateSlicer.secondaryColor.value = { value: settings.secondaryColor };
                        }

                        if (settings.fontSize !== undefined && typeof settings.fontSize === 'number') {
                            this.formattingSettings.dateSlicer.fontSize.value = settings.fontSize;
                        }
                    }
                }
            } else {
                // Use default settings if no data view
                this.formattingSettings = new VisualFormattingSettingsModel();
            }
        } catch (error) {
            this.debugLogger.logError(`Error updating formatting settings: ${error}`);
        }
    }

    /**
     * Check if date column is available for filtering
     * @param options Visual update options
     */
    private checkDateColumnAvailability(options: VisualUpdateOptions): void {
        try {
            if (options.dataViews && options.dataViews[0]) {
                const hasDateColumn = this.filterManager.hasDateColumn(options.dataViews[0]);

                if (hasDateColumn) {
                    // Only log if status changed or verbose logging enabled
                    // this.debugLogger.logInfo("Date column configured");
                } else {
                    this.debugLogger.logWarning("No date column found in data view");
                }
            }
        } catch (error) {
            this.debugLogger.logError(`Error checking date column availability: ${error}`);
        }
    }

    /**
     * Initialize the UI components
     */
    private initializeUI(): void {
        try {
            this.uiManager.createUI();
            this.uiManager.setupEventHandlers();

            this.debugLogger.logInfo("UI initialized successfully");
        } catch (error) {
            this.debugLogger.logError(`Error initializing UI: ${error}`);
        }
    }

    /**
     * Apply current settings to the UI
     */
    private applySettings(): void {
        try {
            if (!this.formattingSettings) {
                return;
            }

            const settings = this.formattingSettings.dateSlicer;

            // Set visibility conditions for settings
            settings.setVisibility();

            const selectionMode = settings.selectionMode.value.value as SelectionMode;
            this.uiManager.switchSelectionMode(selectionMode);

            // Update hierarchy format if in hierarchy mode
            if (selectionMode === SelectionMode.Hierarchy) {
                const hierarchyFormat = settings.hierarchyFormat.value.value as DateHierarchyFormat;
                const sortOrder = settings.hierarchySortOrder.value.value as string;
                this.hierarchyManager.setHierarchyFormat(hierarchyFormat);
                this.uiManager.setHierarchyFormat(hierarchyFormat);
                this.uiManager.setHierarchySortOrder(sortOrder);
            }

            // Apply visual styles
            this.uiManager.applyStyles(
                settings.primaryColor.value.value,
                settings.secondaryColor.value.value,
                settings.fontSize.value,
                {
                    fontSize: settings.rangeSelectorFontSize.value,
                    fontFamily: settings.rangeSelectorFontFamily.value,
                    color: settings.rangeSelectorFontColor.value.value
                },
                {
                    fontSize: settings.hierarchyFontSize.value,
                    fontFamily: settings.hierarchyFontFamily.value,
                    color: settings.hierarchyFontColor.value.value
                },
                {
                    fontSize: settings.buttonsFontSize.value,
                    fontFamily: settings.buttonsFontFamily.value,
                    color: settings.buttonsFontColor.value.value
                }
            );

            // Toggle debug information
            this.uiManager.toggleDebugInfo(settings.debugMode.value);

            // Handle default range change
            const defaultRange = settings.defaultRange.value.value as DateRangeType;
            if (defaultRange !== DateRangeType.Custom) {
                const dateRange = this.dateRangeCalculator.calculateDateRange(defaultRange);
                this.currentDateRange = dateRange;
                this.uiManager.updateDateRangeDisplay(dateRange);
                this.uiManager.setSelectedRangeType(defaultRange);
            }

            this.debugLogger.logInfo("Settings applied to UI");
        } catch (error) {
            this.debugLogger.logError(`Error applying settings: ${error}`);
        }
    }

    /**
     * Apply default date range filter (Updates UI AND applies filter to PBI)
     */
    private applyDefaultDateRange(): void {
        try {
            if (!this.formattingSettings) return;

            const defaultRangeType = this.formattingSettings.dateSlicer.defaultRange.value.value as DateRangeType;
            
            // Skip if custom, as we don't have start/end dates for "default custom"
            if (defaultRangeType === DateRangeType.Custom) {
                return;
            }

            const dateRange = this.dateRangeCalculator.calculateDateRange(defaultRangeType);

            this.currentDateRange = dateRange;
            this.uiManager.updateDateRangeDisplay(dateRange);
            this.uiManager.setSelectedRangeType(defaultRangeType);

            // Apply filter to Power BI
            this.filterManager.applyDateFilter(dateRange, this.host);

            this.debugLogger.logInfo(`Default date range filter applied: ${defaultRangeType}`);
        } catch (error) {
            this.debugLogger.logError(`Error applying default date range: ${error}`);
        }
    }

    /**
     * Set the default date range based on settings (Updates UI Only)
     */
    private setDefaultDateRange(): void {
        try {
            if (!this.formattingSettings) return;

            const defaultRangeType = this.formattingSettings.dateSlicer.defaultRange.value.value as DateRangeType;
            const dateRange = this.dateRangeCalculator.calculateDateRange(defaultRangeType);

            this.currentDateRange = dateRange;
            this.uiManager.updateDateRangeDisplay(dateRange);
            this.uiManager.setSelectedRangeType(defaultRangeType);

            this.debugLogger.logInfo(`Default date range set: ${defaultRangeType}`);
        } catch (error) {
            this.debugLogger.logError(`Error setting default date range: ${error}`);
        }
    }

    /**
     * Set up UI event handlers
     */
    private setupUIEventHandlers(): void {
        try {
            // Handle apply filter action
            this.uiManager.setOnApplyFilter((dateRange: IDateRange) => {
                this.handleApplyFilter(dateRange);
            });

            // Handle clear filter action
            this.uiManager.setOnClearFilter(() => {
                this.handleClearFilter();
            });
        } catch (error) {
            this.debugLogger.logError(`Error setting up UI event handlers: ${error}`);
        }
    }

    /**
     * Handle apply filter action from UI
     * @param dateRange The date range to apply as filter
     */
    private handleApplyFilter(dateRange: IDateRange): void {
        try {
            if (!this.dateRangeCalculator.isValidDateRange(dateRange)) {
                this.debugLogger.logError("Invalid date range provided for filter application");
                return;
            }

            // Update current date range
            this.currentDateRange = dateRange;

            // Update UI display
            this.uiManager.updateDateRangeDisplay(dateRange);

            // Apply filter to Power BI
            this.filterManager.applyDateFilter(dateRange, this.host);

            this.debugLogger.logInfo(
                `Filter applied: ${this.dateRangeCalculator.formatDate(dateRange.startDate)} to ${this.dateRangeCalculator.formatDate(dateRange.endDate)}`
            );
        } catch (error) {
            this.debugLogger.logError(`Error applying filter: ${error}`);
        }
    }

    /**
     * Handle clear filter action from UI
     */
    private handleClearFilter(): void {
        try {
            // Clear filters in Power BI
            this.filterManager.clearFilters(this.host);

            // Reset to default date range
            this.setDefaultDateRange();

            this.debugLogger.logInfo("Filters cleared and reset to default");
        } catch (error) {
            this.debugLogger.logError(`Error clearing filters: ${error}`);
        }
    }

    /**
     * Get current date range (for external access if needed)
     * @returns Current date range or null if not set
     */
    public getCurrentDateRange(): IDateRange | null {
        return this.currentDateRange;
    }

    /**
     * Programmatically set date range (for external control if needed)
     * @param dateRange The date range to set
     */
    public setDateRange(dateRange: IDateRange): void {
        try {
            if (this.dateRangeCalculator.isValidDateRange(dateRange)) {
                this.handleApplyFilter(dateRange);
            } else {
                this.debugLogger.logError("Invalid date range provided for programmatic setting");
            }
        } catch (error) {
            this.debugLogger.logError(`Error setting date range programmatically: ${error}`);
        }
    }
}