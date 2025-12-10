/*
 *  Power BI Visualizations
 *
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 *
 *  Permission is hereby granted, free of charge, to any person obtaining a copy
 *  of this software and associated documentation files (the ""Software""), to deal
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

import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";
import { DateHierarchyFormat } from "./interfaces/IDateHierarchyManager";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

/**
 * Date Slicer Settings Card
 * Responsible for configuring the date slicer behavior and appearance
 */
class DateSlicerSettings extends FormattingSettingsCard {
    /**
     * Selection mode: Range-based or Hierarchy-based
     */
    selectionMode = new formattingSettings.ItemDropdown({
        name: "selectionMode",
        displayName: "Selection Mode",
        items: [
            { displayName: "Date Range", value: "range" },
            { displayName: "Date Hierarchy", value: "hierarchy" }
        ],
        value: { displayName: "Date Range", value: "range" }
    });

    /**
     * Date hierarchy format (only visible when hierarchy mode is selected)
     */
    hierarchyFormat = new formattingSettings.ItemDropdown({
        name: "hierarchyFormat",
        displayName: "Hierarchy Format",
        items: [
            { displayName: "Year → Month → Day", value: DateHierarchyFormat.YearMonthDay },
            { displayName: "Year → Quarter → Month → Day", value: DateHierarchyFormat.QuarterMonthDay }
        ],
        value: { displayName: "Year → Month → Day", value: DateHierarchyFormat.YearMonthDay }
    });

    /**
     * Allow multiple date selections in hierarchy mode
     */
    allowMultipleSelection = new formattingSettings.ToggleSwitch({
        name: "allowMultipleSelection",
        displayName: "Allow Multiple Selections",
        value: false
    });

    /**
     * Sorting method for hierarchy tree
     */
    hierarchySortOrder = new formattingSettings.ItemDropdown({
        name: "hierarchySortOrder",
        displayName: "Date Sort Order",
        items: [
            { displayName: "Ascending (Oldest First)", value: "asc" },
            { displayName: "Descending (Newest First)", value: "desc" }
        ],
        value: { displayName: "Ascending (Oldest First)", value: "asc" }
    });

    /**
     * Default date range selection (Last 2 Days, Last 7 Days, Last 30 Days, Last 90 Days, Custom)
     */
    defaultRange = new formattingSettings.ItemDropdown({
        name: "defaultRange",
        displayName: "Default Range",
        items: [
            { displayName: "Last Day", value: "lastday" },
            { displayName: "Last 2 Days", value: "last2days" },
            { displayName: "Last 7 Days", value: "last7days" },
            { displayName: "Last 30 Days", value: "last30days" },
            { displayName: "Last 90 Days", value: "last90days" },
            { displayName: "Custom", value: "custom" }
        ],
        value: { displayName: "Last 7 Days", value: "last7days" }
    });

    /**
     * Enable/Disable debug mode for troubleshooting
     */
    debugMode = new formattingSettings.ToggleSwitch({
        name: "debugMode",
        displayName: "Enable Debug Mode",
        value: false
    });

    /**
     * Primary color for the slicer UI
     */
    primaryColor = new formattingSettings.ColorPicker({
        name: "primaryColor",
        displayName: "Primary Color",
        value: { value: "#0078d4" }
    });

    /**
     * Secondary color for buttons and accents
     */
    secondaryColor = new formattingSettings.ColorPicker({
        name: "secondaryColor",
        displayName: "Secondary Color",
        value: { value: "#106ebe" }
    });

    /**
     * Font size for the slicer text
     */
    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Font Size",
        value: 10,
        options: {
            minValue: {
                type: powerbi.visuals.ValidatorType.Min,
                value: 8
            },
            maxValue: {
                type: powerbi.visuals.ValidatorType.Max,
                value: 24
            }
        }
    });

    name: string = "dateSlicer";
    displayName: string = "Date Slicer";
    slices: Array<FormattingSettingsSlice> = [
        this.selectionMode,
        this.hierarchyFormat,
        this.allowMultipleSelection,
        this.hierarchySortOrder,
        this.defaultRange,
        this.debugMode,
        this.primaryColor,
        this.secondaryColor,
        this.fontSize
    ];

    /**
     * Set visibility conditions for settings
     */
    public setVisibility(): void {
        // Show hierarchy format only when hierarchy mode is selected
        const isHierarchyMode = this.selectionMode.value.value === "hierarchy";
        this.hierarchyFormat.visible = isHierarchyMode;
        this.allowMultipleSelection.visible = isHierarchyMode;
        this.hierarchySortOrder.visible = isHierarchyMode;

        // Show default range only when range mode is selected
        const isRangeMode = this.selectionMode.value.value === "range";
        this.defaultRange.visible = isRangeMode;
    }
}

/**
 * Visual formatting settings model class
 * Single Responsibility: Manages all formatting settings for the visual
 */
export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    // Create formatting settings model formatting cards
    dateSlicer = new DateSlicerSettings();

    cards = [this.dateSlicer];

    /**
     * Debug method to log current settings values
     */
    public logSettings(): void {
        console.log("Current settings values:", {
            selectionMode: this.dateSlicer.selectionMode.value,
            hierarchyFormat: this.dateSlicer.hierarchyFormat.value,
            defaultRange: this.dateSlicer.defaultRange.value,
            debugMode: this.dateSlicer.debugMode.value,
            primaryColor: this.dateSlicer.primaryColor.value,
            secondaryColor: this.dateSlicer.secondaryColor.value,
            fontSize: this.dateSlicer.fontSize.value
        });
    }
}

/**
 * Enum for predefined date ranges
 */
export enum DateRangeType {
    LastDay = "lastday",
    Last2Days = "last2days",
    Last7Days = "last7days",
    Last30Days = "last30days",
    Last90Days = "last90days",
    Custom = "custom"
}

/**
 * Enum for selection modes
 */
export enum SelectionMode {
    Range = "range",
    Hierarchy = "hierarchy"
}

/**
 * Interface for date range data
 */
export interface IDateRange {
    startDate: Date;
    endDate: Date;
    type: DateRangeType;
    selectedDates?: Date[]; // Optional array for hierarchy mode with multiple specific dates
}
