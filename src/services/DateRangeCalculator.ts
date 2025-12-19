/*
 *  Power BI Date Slicer Visual
 *  
 *  Date Range Calculator Implementation
 *  Single Responsibility: Handle all date range calculations
 *  
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 */

"use strict";

import { DateRangeType, IDateRange } from "../settings";
import { IDateRangeCalculator } from "../interfaces/IDateRangeCalculator";

/**
 * Implementation of date range calculation service
 * Single Responsibility: Calculate different types of date ranges
 * Open/Closed Principle: Open for extension (new range types), closed for modification
 */
export class DateRangeCalculator implements IDateRangeCalculator {
    /**
     * Calculate date range based on predefined types
     * @param rangeType The type of date range to calculate
     * @returns IDateRange object with start and end dates
     */
    public calculateDateRange(rangeType: DateRangeType): IDateRange {
        // Get "Now" in local time, but represent as UTC date at 00:00 or 23:59
        // This ensures toISOString() matches the user's local calendar day
        const now = new Date();
        
        // Construct "end of today" in UTC
        // We use local getter to find "today is 12th" and make it 12th UTC
        const endDate = new Date(Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            23, 59, 59, 999
        ));

        let startDate: Date;

        switch (rangeType) {
            case DateRangeType.LastDay:
                // Last Day = Yesterday
                const yesterdayEnd = new Date(endDate);
                yesterdayEnd.setUTCDate(yesterdayEnd.getUTCDate() - 1);
                return {
                    startDate: this.getStartOfDayUTC(yesterdayEnd),
                    endDate: yesterdayEnd,
                    type: rangeType
                };

            case DateRangeType.Last2Days:
                startDate = this.subtractDaysUTC(endDate, 1); // Today + Yesterday
                break;
            case DateRangeType.Last7Days:
                startDate = this.subtractDaysUTC(endDate, 6); // Today + 6 past days = 7 days total
                break;
            case DateRangeType.Last30Days:
                startDate = this.subtractDaysUTC(endDate, 29);
                break;
            case DateRangeType.Last90Days:
                startDate = this.subtractDaysUTC(endDate, 89);
                break;
            case DateRangeType.Custom:
            default:
                startDate = new Date(endDate);
                break;
        }

        startDate.setUTCHours(0, 0, 0, 0);

        return {
            startDate,
            endDate,
            type: rangeType
        };
    }

    /**
     * Create custom date range
     * @param startDate Start date for the range (assumed to be correct Day)
     * @param endDate End date for the range (assumed to be correct Day)
     * @returns IDateRange object with custom dates normalized to UTC boundaries
     */
    public createCustomRange(startDate: Date, endDate: Date): IDateRange {
        // We assume input dates might be local or UTC but represent the correct "Day" components.
        // We will extract the Y/M/D and reconstruction in UTC.
        
        // Inputs from UIManager (new Date("YYYY-MM-DD")) are typically UTC 00:00:00Z already.
        // But to be absolutely safe (in case of browser variations or local new Date constructs),
        // we extract the UTC components if they are UTC-like, or local if needed.
        // Given UIManager uses new Date(inputValue), and input type="date" value is YYYY-MM-DD.
        // Standard says new Date("YYYY-MM-DD") is UTC.
        // So we strictly use UTC getters.
        
        const adjustedStartDate = new Date(Date.UTC(
            startDate.getUTCFullYear(),
            startDate.getUTCMonth(),
            startDate.getUTCDate(),
            0, 0, 0, 0
        ));

        const adjustedEndDate = new Date(Date.UTC(
            endDate.getUTCFullYear(),
            endDate.getUTCMonth(),
            endDate.getUTCDate(),
            23, 59, 59, 999
        ));

        return {
            startDate: adjustedStartDate,
            endDate: adjustedEndDate,
            type: DateRangeType.Custom
        };
    }

    /**
     * Validate if a date range is valid
     * @param dateRange The date range to validate
     * @returns True if valid, false otherwise
     */
    public isValidDateRange(dateRange: IDateRange): boolean {
        if (!dateRange || !dateRange.startDate || !dateRange.endDate) {
            return false;
        }

        return dateRange.startDate <= dateRange.endDate;
    }

    /**
     * Subtract days from a given date (UTC safe)
     * @param date The base date
     * @param days Number of days to subtract
     * @returns New date with days subtracted
     */
    private subtractDaysUTC(date: Date, days: number): Date {
        const result = new Date(date);
        result.setUTCDate(result.getUTCDate() - days);
        return result;
    }

    private getStartOfDayUTC(date: Date): Date {
        const result = new Date(date);
        result.setUTCHours(0, 0, 0, 0);
        return result;
    }

    /**
     * Format date for display purposes
     * @param date The date to format
     * @returns Formatted date string
     */
    public formatDate(date: Date): string {
        // Use UTC components to avoid shifting when displaying
        // because our internal state is now strictly UTC-based representation of the selected day.
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC' // Important: force UTC so that 00:00 doesn't shift locally
        });
    }

    /**
     * Get display text for date range type
     * @param rangeType The range type
     * @returns Display text for the range type
     */
    public getRangeTypeDisplayText(rangeType: DateRangeType): string {
        switch (rangeType) {
            case DateRangeType.LastDay:
                return "Last Day";
            case DateRangeType.Last2Days:
                return "Last 2 Days";
            case DateRangeType.Last7Days:
                return "Last 7 Days";
            case DateRangeType.Last30Days:
                return "Last 30 Days";
            case DateRangeType.Last90Days:
                return "Last 90 Days";
            case DateRangeType.Custom:
                return "Custom Range";
            default:
                return "Unknown Range";
        }
    }
}
