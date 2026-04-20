# Cake TPO Leaderboard — Salesforce deployment

This folder is an SFDX-ready bundle that wires the React leaderboard to live Opportunity data via Apex.

## What's in here

```
force-app/main/default/
├── classes/
│   └── CakeTPOLeaderboardController.cls     # @AuraEnabled SOQL aggregator
├── lwc/cakeTpoLeaderboard/                  # LWC wrapper — iframe + postMessage bridge
└── staticresources/
    └── CakeTPOLeaderboard.resource-meta.xml # metadata for the zipped app bundle
```

## Data flow

```
Salesforce dashboard
  └─ cakeTpoLeaderboard LWC
       ├─ @wire getLeaderboard()  ── Apex ── SOQL ── Opportunity
       └─ <iframe src=$Resource.CakeTPOLeaderboard>  (React app)
              ▲
              └── postMessage({ type: 'cake-data', payload }) when iframe posts 'cake-ready'
```

One Apex call on mount. When the dashboard refreshes, `refreshApex` re-runs the query and re-posts the payload. The React app never calls Salesforce directly — it just renders whatever the LWC hands it.

## Before deploying — schema you must confirm

Edit the top of `CakeTPOLeaderboardController.cls`:

```apex
private static final String SUBMITTED_DATE_FIELD = 'Submitted_Date__c';
private static final String FUNDED_DATE_FIELD    = 'Funded_Date__c';
private static final Set<String> EXCLUDED_STAGES = new Set<String>{
    'Closed Lost', 'Withdrawn', 'Denied'
};
```

The controller assumes:
- Standard `Opportunity` object
- `Amount` for loan $ volume
- A date field indicating when a loan was **submitted** (used to bucket Today / WTD / MTD)
- A separate date field indicating when a loan was **funded** (used for MTD Funded)
- `StageName` values to exclude from submission counts (denied / withdrawn)
- `OwnerId` is the AE

If your shop uses a custom object (`Loan__c`, etc.), swap `Opportunity` → your object in the two SOQL queries and update the field names above.

## Custom metadata (optional but recommended)

The controller reads goals from custom metadata so ops can edit them without code deploys:

**`Cake_Team_Goals__mdt`** — single record with team-wide goals
- `MTD_Subs_Goal__c` (Number)
- `MTD_Volume_Goal__c` (Currency)
- `MTD_Funded_Goal__c` (Currency)

**`Cake_AE_Goal__mdt`** — one record per AE for individual goal pacing
- `User_Id__c` (Text, 18) — the AE's User record ID
- `MTD_Volume_Goal__c` (Currency)

If these aren't deployed, the controller falls back to hardcoded defaults (900 subs, $500M team vol, $250M funded, $20M/AE). Create them first for anything production.

## Deployment — Workbench (recommended for this bundle)

A ready-to-deploy zip is pre-built at:

```
salesforce/deploy/cake-tpo-leaderboard-deploy.zip
```

It contains the classic-format `unpackaged/` layout that Workbench expects:

```
unpackaged/
├── package.xml
├── classes/        CakeTPOLeaderboardController + test class
├── lwc/            cakeTpoLeaderboard bundle
├── objects/        Cake_Team_Goals__mdt + Cake_AE_Goal__mdt
└── staticresources/ CakeTPOLeaderboard.resource (zipped React app)
```

**Before deploying**, if your Opportunity schema differs:
1. Unzip, open `unpackaged/classes/CakeTPOLeaderboardController.cls`
2. Edit the field placeholders at the top (SUBMITTED_DATE_FIELD, FUNDED_DATE_FIELD, EXCLUDED_STAGES)
3. Re-zip the `unpackaged/` folder

**Workbench steps:**
1. Sign in at https://workbench.developerforce.com → pick your env (production / sandbox)
2. **Migration → Deploy**
3. Upload `cake-tpo-leaderboard-deploy.zip`
4. Check: ☑ **Rollback On Error**, Test Level = **RunSpecifiedTests**, specify `CakeTPOLeaderboardControllerTest`
5. Click **Next → Deploy** — watch the status page until it says Succeeded
6. Confirm the four components appear in Setup:
   - Apex Classes: `CakeTPOLeaderboardController`, `CakeTPOLeaderboardControllerTest`
   - Lightning Components: `cakeTpoLeaderboard`
   - Custom Metadata Types: `Cake Team Goals`, `Cake AE Goal`
   - Static Resource: `CakeTPOLeaderboard`

**After deploy:**
1. **Setup → Custom Metadata Types → Cake Team Goals → Manage Records** — add one record with your MTD goals
2. **Cake AE Goal → Manage Records** — add one record per AE (User Id + MTD Volume Goal)
3. Open a Lightning dashboard or App Builder page → **Components** → drag **Cake TPO AE Leaderboard**
4. Set **Initial view** to `board` or `scorecard`, leave **Rep override** blank to auto-detect the running user
5. Save + activate

## Alternative: SFDX CLI

If you prefer CLI over Workbench, the source-format tree at `force-app/` deploys with:

```bash
cd salesforce
sf project deploy start -d force-app -o <your-org-alias> \
  --test-level RunSpecifiedTests --tests CakeTPOLeaderboardControllerTest
```

Regenerating the deploy zip after edits:

```bash
cd salesforce/deploy && rm cake-tpo-leaderboard-deploy.zip && zip -r cake-tpo-leaderboard-deploy.zip unpackaged/
```

## Notes / gotchas

- **`cacheable=true`** on the Apex method means dashboard refreshes will re-query. If you need more aggressive caching, remove it and control refresh at the LWC level.
- **Cross-origin `postMessage`**: the LWC currently posts with `'*'` for the target origin. In production, lock it to your Visualforce host (e.g. `https://<your-domain>--c.vf.force.com`) to prevent data leakage if the iframe is compromised.
- **Large teams**: the aggregate queries are capped at SOQL row limits (50K). Should be fine for 100s of AEs. For thousands, consider pre-aggregating nightly into a custom object.
- **Streak computation** scans a 30-day window. If you want longer streaks (60, 90 days), bump `windowStart` in the controller.
- **TV / standalone mode**: the React app still works standalone (with `data.js` mock data) when not hosted in the LWC. Use for the sales-floor TV preview.
