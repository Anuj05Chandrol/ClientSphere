# 01 · Profiles, relationship controls, pipeline, timeline, dashboards and import screens

**Core verified · 91/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are 29 / 21 / 12 / 15 / 14.

## Objective

Build lead/contact/company profiles, relationship views, pipeline Kanban, opportunity detail, activity timeline, import wizard, and sales dashboards. 

## Handbook checklist
 
-  Create the required implementation in the project repository using clear module boundaries and readable naming. 
-  Validate inputs and handle expected failures; do not expose stack traces, credentials, or sensitive data to end users. 
-  Add automated tests for the main success path, invalid input, authorization or boundary cases, and at least one failure path. 
-  Record setup/configuration steps and explain important design decisions in the project documentation. 

## Acceptance criteria
 
-  The feature can be run and demonstrated from the documented setup instructions. 
-  The expected business behavior is enforced by the backend/service, not just simulated in the interface. 
-  Relevant automated tests pass and test results are included in the submission. 
-  The implementation handles invalid input and foreseeable failure conditions with useful, safe errors. 
-  The learner can explain the design, demonstrate the feature, and make a small requested change during review.

## Implementation and verification

[app/page.tsx](../../app/page.tsx) · [app/features.tsx](../../app/features.tsx) · [app/insights.tsx](../../app/insights.tsx) · [app/controls.tsx](../../app/controls.tsx) · [tests/accessibility.mjs](../../tests/accessibility.mjs) · [tests/browsers.mjs](../../tests/browsers.mjs) · [tests/keyboard.mjs](../../tests/keyboard.mjs) · [app/style.css](../../app/style.css)

Open Contacts, Pipeline and Timeline, then use the Settings member editor. Edge verified desktop and mobile navigation, preview, registration, import and callbacks. Vitest exercised authentication errors. All seven tablet states passed the scoped axe audit after title and contrast fixes. The recorded tour verifies report drill-down and editable scoring. Edge, Firefox and WebKit passed login, relationship navigation, pipeline, import preview and logout. The named editor traps Tab and Shift+Tab, restores focus after Escape and exposes a visible outline. The Leads viewport check passed at 320 CSS pixels.

[browser.log](../browser.log) · [frontend.log](../frontend.log) · [incident-browser.log](../incident-browser.log) · [axe.log](../axe.log) · [recording.log](../recording.log) · [cross-engine.log](../cross-engine.log) · [browsers.json](../browsers.json) · [browser-index.md](../browser-index.md) · [keyboard.json](../keyboard.json) · [accessibility.json](../accessibility.json)

[Activities](screenshots/Activities.png) · [Calls](screenshots/Calls.png) · [Companies-profile](screenshots/Companies-profile.png) · [Companies](screenshots/Companies.png) · [Contacts-profile](screenshots/Contacts-profile.png) · [Contacts](screenshots/Contacts.png) · [Emails](screenshots/Emails.png) · [Leads-profile](screenshots/Leads-profile.png) · [Leads](screenshots/Leads.png) · [Login](screenshots/Login.png) · [Mobile-leads](screenshots/Mobile-leads.png) · [Mobile-timeline](screenshots/Mobile-timeline.png) · [Opportunities-profile](screenshots/Opportunities-profile.png) · [Opportunities](screenshots/Opportunities.png) · [Pipeline](screenshots/Pipeline.png) · [Pipelines](screenshots/Pipelines.png) · [Rules-profile](screenshots/Rules-profile.png) · [Tasks](screenshots/Tasks.png) · [Timeline](screenshots/Timeline.png)

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

Checks cover the tested screens and keyboard interactions. No screen-reader user study was performed.

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.
