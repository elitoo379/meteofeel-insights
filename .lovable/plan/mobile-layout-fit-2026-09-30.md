# Mobile layout fit

## Goal

Make every public and signed-in page fit cleanly within a phone screen while preserving the current desktop layout from the `sm` breakpoint upward.

## Changes

- Rework the mobile header so the brand and controls do not collide or overflow.
- Stack or resize page actions, headings, form rows, slider labels, weather readings, charts, filters, and tables only on small screens.
- Keep wide data tables horizontally scrollable where compressing columns would make them unreadable.
- Add safe global overflow handling without hiding content that users need.
- Correct the existing survey question naming typo that currently prevents a clean build.

## Validation

- Check all content pages at 411×746 and confirm there is no page-level horizontal overflow.
- Recheck representative pages at desktop width to confirm their layout remains unchanged.
- Confirm the latest app build is clean.