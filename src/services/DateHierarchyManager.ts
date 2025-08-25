/*
 *  Power BI Date Slicer Visual
 *  
 *  Date Hierarchy Manager Service
 *  Single Responsibility Principle: Manages date hierarchy operations
 *  
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 */

"use strict";

import { 
    IDateHierarchyManager, 
    DateHierarchyFormat, 
    IDateHierarchyLevel, 
    IDateHierarchySelection 
} from "../interfaces/IDateHierarchyManager";
import { DebugLogger } from "./DebugLogger";

/**
 * Implementation of date hierarchy management
 * Single Responsibility: Handle all date hierarchy operations
 * Open/Closed Principle: Can be extended with new hierarchy formats
 */
export class DateHierarchyManager implements IDateHierarchyManager {
    private currentFormat: DateHierarchyFormat;
    private logger: DebugLogger;

    /**
     * Constructor
     * Dependency Injection: Receives logger dependency
     */
    constructor(logger: DebugLogger) {
        this.logger = logger;
        this.currentFormat = DateHierarchyFormat.YearMonthDay;
        this.logger.logInfo("DateHierarchyManager initialized");
    }

    /**
     * Set the date hierarchy format
     */
    public setHierarchyFormat(format: DateHierarchyFormat): void {
        this.currentFormat = format;
        this.logger.logInfo(`Hierarchy format set to: ${format}`);
    }

    /**
     * Get available hierarchy levels for a given format
     */
    public getAvailableLevels(format: DateHierarchyFormat): string[] {
        switch (format) {
            case DateHierarchyFormat.YearMonthDay:
                return ["Year", "Month", "Day"];
            case DateHierarchyFormat.QuarterMonthDay:
                return ["Quarter", "Month", "Day"];
            case DateHierarchyFormat.YearMonthDate:
                return ["Year", "Month", "Date"];
            default:
                this.logger.logError(`Unknown format: ${format}`);
                return [];
        }
    }

    /**
     * Convert hierarchy selection to date range
     */
    public convertHierarchyToDateRange(selection: IDateHierarchySelection): { startDate: Date, endDate: Date } {
        try {
            const startDate = this.hierarchyToDate(selection.startHierarchy, selection.format, true);
            const endDate = this.hierarchyToDate(selection.endHierarchy, selection.format, false);

            this.logger.logInfo(`Converted hierarchy to date range: ${startDate.toISOString()} - ${endDate.toISOString()}`);

            return { startDate, endDate };
        } catch (error) {
            this.logger.logError(`Error converting hierarchy to date range: ${error}`);
            const now = new Date();
            return { startDate: now, endDate: now };
        }
    }

    /**
     * Build hierarchy levels for a given date and format
     */
    public buildHierarchyLevels(date: Date, format: DateHierarchyFormat): IDateHierarchyLevel[] {
        const levels: IDateHierarchyLevel[] = [];

        switch (format) {
            case DateHierarchyFormat.YearMonthDay:
                levels.push(
                    { level: 0, displayName: "Year", value: date.getFullYear(), format },
                    { level: 1, displayName: "Month", value: date.getMonth() + 1, format },
                    { level: 2, displayName: "Day", value: date.getDate(), format }
                );
                break;

            case DateHierarchyFormat.QuarterMonthDay:
                const quarter = Math.floor(date.getMonth() / 3) + 1;
                levels.push(
                    { level: 0, displayName: "Quarter", value: quarter, format },
                    { level: 1, displayName: "Month", value: date.getMonth() + 1, format },
                    { level: 2, displayName: "Day", value: date.getDate(), format }
                );
                break;

            case DateHierarchyFormat.YearMonthDate:
                levels.push(
                    { level: 0, displayName: "Year", value: date.getFullYear(), format },
                    { level: 1, displayName: "Month", value: date.getMonth() + 1, format },
                    { level: 2, displayName: "Date", value: date.getDate(), format }
                );
                break;

            default:
                this.logger.logError(`Unknown format in buildHierarchyLevels: ${format}`);
        }

        return levels;
    }

    /**
     * Validate hierarchy selection
     */
    public validateHierarchySelection(selection: IDateHierarchySelection): boolean {
        try {
            // Check if both start and end hierarchies have the correct number of levels
            const expectedLevels = this.getAvailableLevels(selection.format).length;
            
            if (selection.startHierarchy.length !== expectedLevels || 
                selection.endHierarchy.length !== expectedLevels) {
                return false;
            }

            // Validate that start date is before or equal to end date
            const startDate = this.hierarchyToDate(selection.startHierarchy, selection.format, true);
            const endDate = this.hierarchyToDate(selection.endHierarchy, selection.format, false);

            return startDate <= endDate;
        } catch (error) {
            this.logger.logError(`Error validating hierarchy selection: ${error}`);
            return false;
        }
    }

    /**
     * Get current date in hierarchy format
     */
    public getCurrentDateHierarchy(format: DateHierarchyFormat): IDateHierarchyLevel[] {
        return this.buildHierarchyLevels(new Date(), format);
    }

    /**
     * Private helper: Convert hierarchy levels to Date object
     * @param hierarchy The hierarchy levels
     * @param format The hierarchy format
     * @param isStartDate Whether this is for start of period (true) or end of period (false)
     */
    private hierarchyToDate(hierarchy: IDateHierarchyLevel[], format: DateHierarchyFormat, isStartDate: boolean): Date {
        let year: number, month: number, day: number;

        switch (format) {
            case DateHierarchyFormat.YearMonthDay:
            case DateHierarchyFormat.YearMonthDate:
                year = Number(hierarchy[0].value);
                month = Number(hierarchy[1].value) - 1; // JavaScript months are 0-indexed
                day = Number(hierarchy[2].value);
                break;

            case DateHierarchyFormat.QuarterMonthDay:
                const quarter = Number(hierarchy[0].value);
                month = Number(hierarchy[1].value) - 1; // JavaScript months are 0-indexed
                day = Number(hierarchy[2].value);
                
                // Calculate year based on quarter (assuming current year for now)
                // This could be enhanced to include year selection in the UI
                year = new Date().getFullYear();
                break;

            default:
                throw new Error(`Unsupported format: ${format}`);
        }

        const date = new Date(year, month, day);

        // If this is for end date, set to end of day
        if (!isStartDate) {
            date.setHours(23, 59, 59, 999);
        } else {
            date.setHours(0, 0, 0, 0);
        }

        return date;
    }

    /**
     * Get formatted display string for hierarchy levels
     */
    public getHierarchyDisplayString(hierarchy: IDateHierarchyLevel[], format: DateHierarchyFormat): string {
        try {
            switch (format) {
                case DateHierarchyFormat.YearMonthDay:
                    return `${hierarchy[0].value}-${String(hierarchy[1].value).padStart(2, '0')}-${String(hierarchy[2].value).padStart(2, '0')}`;
                
                case DateHierarchyFormat.QuarterMonthDay:
                    return `Q${hierarchy[0].value}-${String(hierarchy[1].value).padStart(2, '0')}-${String(hierarchy[2].value).padStart(2, '0')}`;
                
                case DateHierarchyFormat.YearMonthDate:
                    return `${hierarchy[0].value}-${String(hierarchy[1].value).padStart(2, '0')}-${String(hierarchy[2].value).padStart(2, '0')}`;
                
                default:
                    return "Invalid Format";
            }
        } catch (error) {
            this.logger.logError(`Error formatting hierarchy display: ${error}`);
            return "Error";
        }
    }
}
