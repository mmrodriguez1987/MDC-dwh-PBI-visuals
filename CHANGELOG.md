# Changelog

All notable changes to this Power BI Date Slicer Visual will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.4.0] - 2025-08-26

### Fixed
- **Visual Feedback**: Enhanced styling with `!important` rules to override Power BI defaults
- **Immediate Updates**: Added forced DOM reflow to ensure visual refreshes
- **Transition Effects**: Added smooth 0.3-second transitions for all setting changes
- **Mode Switching**: Enhanced visual feedback when switching between Range/Hierarchy modes

### Added
- **Visual Transitions**: Smooth animations for color and font changes
- **Force Refresh**: DOM manipulation to ensure visual updates are visible
- **Enhanced Debug Panel**: Timestamp, border effects, and improved styling
- **Mode Indicators**: Data attributes and opacity transitions for mode switching

### Technical
- CSS styles now use `!important` for critical properties
- Added forced reflow mechanism (`display: none` → `offsetHeight` → `display: ''`)
- Enhanced console logging with color and font values
- Improved visual feedback for all settings changes

## [1.2.3.0] - 2025-08-26

### Fixed
- **Settings Application**: Enhanced settings processing to ensure changes are properly applied to the visual
- **Debug Logging**: Added comprehensive console logging for settings changes and UI updates
- **UI Updates**: Improved UI refresh logic when settings change
- **Style Application**: Fixed style element management to prevent conflicts
- **Settings Visibility**: Improved troubleshooting for settings not applying correctly

### Added
- **Enhanced Debugging**: Console logging for all major settings operations
- **Settings Troubleshooting Guide**: Comprehensive guide for debugging settings issues
- **UI State Logging**: Detailed logging for UI component state changes

### Technical
- Enhanced `applySettings()` method with detailed logging
- Improved `UIManager.applyStyles()` with better style element management
- Added logging to `toggleDebugInfo()` and `setSelectedRangeType()` methods
- Fixed variable naming conflicts in style management

## [1.2.2.0] - 2025-08-26

### Added
- **Hierarchical Date Selection Mode**: New selection mode allowing users to define date ranges using hierarchical date structures
- **Multiple Hierarchy Formats**: Support for three hierarchy formats:
  - `YYYY-MM-DD` (Year-Month-Day)
  - `QQ-MM-DD` (Quarter-Month-Day)
  - `YYYY-MM-Date` (Year-Month-Date)
- **Selection Mode Toggle**: Users can switch between "Date Range" and "Date Hierarchy" modes in settings
- **Conditional Settings Visibility**: Hierarchy format setting only appears when hierarchy mode is selected
- **Enhanced Debug Logging**: Comprehensive logging for hierarchy operations and mode switching
- **New Service Architecture**: 
  - `DateHierarchyManager` service for hierarchy operations
  - `IDateHierarchyManager` interface following SOLID principles
- **Responsive Hierarchy UI**: Clean, modern interface for hierarchy-based date selection
- **Advanced Error Handling**: Robust error handling for hierarchy conversions and validations

### Changed
- **Settings Panel**: Reorganized to support both range and hierarchy modes
- **UI Architecture**: Enhanced UIManager to support dual-mode operation
- **Capabilities Configuration**: Simplified data roles to focus on date column requirements
- **Code Architecture**: Improved adherence to SOLID principles with new interfaces and services

### Fixed
- **Settings Panel Issues**: Resolved conflicts between manual object definitions and FormattingSettingsService
- **Settings Initialization**: Fixed missing FormattingSettings initialization in constructor
- **Data Role Definition**: Improved from generic category/measure to specific date column role
- **DOM Security**: Replaced innerHTML usage with secure DOM manipulation methods
- **Visual Styling**: Enhanced responsive design and accessibility features

### Technical Improvements
- **SOLID Principles**: Full adherence with proper dependency injection and interface segregation
- **Type Safety**: Complete TypeScript implementation with comprehensive interfaces
- **Security**: Secure DOM manipulation without innerHTML for user data
- **Performance**: Optimized UI rendering with lazy loading for hierarchy controls
- **Documentation**: Comprehensive inline documentation and implementation guides

---

## [1.2.1.3] - Previous Version

### Features
- Date range selection with predefined options (Last 2/7/30/90 days)
- Custom date range selection
- Visual date range display
- Debug mode for troubleshooting
- Customizable styling (colors, fonts)
- Responsive design
- Apply/Clear filter functionality

### Technical Stack
- Power BI API 5.3.0
- TypeScript 5.5.4
- D3.js 7.9.0
- LESS styling
- ESLint for code quality

---

## Version History Summary

### [1.2.2.0] - Current Release
**Major Feature Addition**: Hierarchical date selection with dual-mode operation

### [1.2.1.3] - Previous Stable
**Foundation Release**: Core date range functionality with custom visual framework

---

## Migration Guide

### From 1.2.1.3 to 1.2.2.0

**For End Users:**
- All existing functionality preserved
- New "Selection Mode" option in settings panel
- Choose between "Date Range" (existing) and "Date Hierarchy" (new) modes
- Hierarchy mode provides new date selection interface

**For Developers:**
- New interfaces and services added
- Existing APIs maintained for backward compatibility
- Enhanced error handling and debugging
- Updated capabilities.json (simplified data roles)

**Breaking Changes:**
- None - fully backward compatible

**New Dependencies:**
- No new external dependencies added
- Enhanced internal service architecture

---

## Development Guidelines

### Versioning Strategy
- **Major (X.0.0.0)**: Breaking changes or complete rewrites
- **Minor (X.Y.0.0)**: New features, backward compatible
- **Patch (X.Y.Z.0)**: Bug fixes, small improvements
- **Build (X.Y.Z.B)**: Development iterations, CI/CD builds

### Changelog Maintenance
- Document all user-facing changes
- Include technical improvements
- Note breaking changes prominently
- Provide migration guidance when needed
- Link to detailed documentation for major features

### Future Roadmap
- Custom hierarchy format definitions
- Preset hierarchy ranges
- Enhanced localization support
- Advanced validation rules
- Performance optimizations
- Extended accessibility features

---

## Support and Documentation

- **Implementation Guide**: See `HIERARCHY_IMPLEMENTATION.md`
- **Settings Configuration**: See `SETTINGS_FIXES.md`
- **Code Documentation**: Comprehensive inline comments
- **Issue Tracking**: Report issues through repository channels
- **Contributing**: Follow established coding standards and SOLID principles
