public with sharing class CakeTPOLeaderboardController {

    // ---- Field placeholders -------------------------------------------------
    // Swap these to match your Opportunity schema. These are the ONLY
    // shop-specific bits in this class — change here and nowhere else.
    private static final String SUBMITTED_DATE_FIELD = 'Submitted_Date__c';
    private static final String FUNDED_DATE_FIELD    = 'Funded_Date__c';
    private static final Set<String> EXCLUDED_STAGES = new Set<String>{
        'Closed Lost', 'Withdrawn', 'Denied'
    };
    // -------------------------------------------------------------------------

    @AuraEnabled(cacheable=true)
    public static LeaderboardDto getLeaderboard() {
        Date today       = Date.today();
        Date weekStart   = today.toStartOfWeek();      // Sunday
        Date mondayStart = weekStart.addDays(1);       // Mon for WTD bars (Mon–Sat)
        Date monthStart  = today.toStartOfMonth();
        Date windowStart = today.addDays(-29);         // 30-day window for streak + WTD

        Map<Id, AeRow> byOwner = new Map<Id, AeRow>();

        // --- Submissions: one aggregate query, bucket in Apex ----------------
        String submissionQuery =
            'SELECT OwnerId, Owner.Name ownerName, '
          + 'DAY_ONLY(' + SUBMITTED_DATE_FIELD + ') d, '
          + 'COUNT(Id) cnt, SUM(Amount) vol '
          + 'FROM Opportunity '
          + 'WHERE ' + SUBMITTED_DATE_FIELD + ' >= :windowStart '
          + 'AND '   + SUBMITTED_DATE_FIELD + ' <= :today '
          + 'AND StageName NOT IN :EXCLUDED_STAGES '
          + 'GROUP BY OwnerId, Owner.Name, DAY_ONLY(' + SUBMITTED_DATE_FIELD + ')';

        for (AggregateResult ar : Database.query(submissionQuery)) {
            Id    ownerId = (Id)      ar.get('OwnerId');
            Date  d       = (Date)    ar.get('d');
            Integer cnt   = (Integer) ar.get('cnt');
            Decimal vol   = (Decimal) (ar.get('vol') == null ? 0 : ar.get('vol'));

            AeRow row = byOwner.get(ownerId);
            if (row == null) {
                row = new AeRow((String) ar.get('ownerName'));
                byOwner.put(ownerId, row);
            }

            if (d == today)                          { row.today.subs += cnt; row.today.vol += vol; }
            if (d >= weekStart  && d <= today)       { row.wtd.subs   += cnt; row.wtd.vol   += vol; }
            if (d >= monthStart && d <= today)       { row.mtd.subs   += cnt; row.mtd.vol   += vol; }

            // WTD bar chart: Mon..Sat
            if (d >= mondayStart && d <= today) {
                Integer idx = Integer.valueOf(
                    Datetime.newInstance(d, Time.newInstance(0,0,0,0)).format('u')
                ) - 1; // u = 1(Mon)..7(Sun)
                if (idx >= 0 && idx <= 5) row.wtd.days[idx] += cnt;
            }

            row.submissionDaysSet.add(d);
        }

        // --- Funded (MTD): separate query, keys on Funded_Date__c ------------
        String fundedQuery =
            'SELECT OwnerId, Owner.Name ownerName, '
          + 'COUNT(Id) cnt, SUM(Amount) vol '
          + 'FROM Opportunity '
          + 'WHERE ' + FUNDED_DATE_FIELD + ' >= :monthStart '
          + 'AND '   + FUNDED_DATE_FIELD + ' <= :today '
          + 'GROUP BY OwnerId, Owner.Name';

        for (AggregateResult ar : Database.query(fundedQuery)) {
            Id  ownerId = (Id) ar.get('OwnerId');
            AeRow row = byOwner.get(ownerId);
            if (row == null) {
                row = new AeRow((String) ar.get('ownerName'));
                byOwner.put(ownerId, row);
            }
            row.funded.count = (Integer) ar.get('cnt');
            row.funded.vol   = (Decimal) (ar.get('vol') == null ? 0 : ar.get('vol'));
        }

        // --- Per-rep goals from custom metadata ------------------------------
        Map<Id, Decimal> goalByOwner = new Map<Id, Decimal>();
        for (Cake_AE_Goal__mdt g : [
            SELECT User_Id__c, MTD_Volume_Goal__c FROM Cake_AE_Goal__mdt
        ]) {
            if (g.User_Id__c != null) goalByOwner.put(g.User_Id__c, g.MTD_Volume_Goal__c);
        }

        // --- Compute streaks, finalize rows ----------------------------------
        for (Id ownerId : byOwner.keySet()) {
            AeRow row = byOwner.get(ownerId);
            Integer streak = 0;
            Date cursor = today;
            while (row.submissionDaysSet.contains(cursor)) {
                streak++;
                cursor = cursor.addDays(-1);
            }
            row.streak = streak;
            row.goal   = goalByOwner.containsKey(ownerId)
                       ? goalByOwner.get(ownerId)
                       : 20000000; // default if not configured
            row.submissionDaysSet = null; // don't serialize the scratch set
        }

        // --- Team-level goals (single custom metadata record) ----------------
        TeamGoals teamGoals = new TeamGoals();
        List<Cake_Team_Goals__mdt> teamGoalRecs = [
            SELECT MTD_Subs_Goal__c, MTD_Volume_Goal__c, MTD_Funded_Goal__c
            FROM Cake_Team_Goals__mdt
            LIMIT 1
        ];
        if (!teamGoalRecs.isEmpty()) {
            Cake_Team_Goals__mdt t = teamGoalRecs[0];
            teamGoals.mtdSubsGoal   = (Integer) t.MTD_Subs_Goal__c;
            teamGoals.mtdVolGoal    = t.MTD_Volume_Goal__c;
            teamGoals.mtdFundedGoal = t.MTD_Funded_Goal__c;
        } else {
            teamGoals.mtdSubsGoal   = 900;
            teamGoals.mtdVolGoal    = 500000000;
            teamGoals.mtdFundedGoal = 250000000;
        }

        LeaderboardDto dto = new LeaderboardDto();
        dto.aes          = byOwner.values();
        dto.teamGoals    = teamGoals;
        dto.refreshedAt  = Datetime.now();
        return dto;
    }

    // ---- DTOs (shape matches data.js exactly) -------------------------------

    public class LeaderboardDto {
        @AuraEnabled public List<AeRow> aes;
        @AuraEnabled public TeamGoals teamGoals;
        @AuraEnabled public Datetime refreshedAt;
    }

    public class AeRow {
        @AuraEnabled public String  name;
        @AuraEnabled public CountVol today  = new CountVol();
        @AuraEnabled public WtdBlock wtd    = new WtdBlock();
        @AuraEnabled public CountVol mtd    = new CountVol();
        @AuraEnabled public FundedBlock funded = new FundedBlock();
        @AuraEnabled public Decimal goal;
        @AuraEnabled public Integer streak  = 0;
        public Set<Date> submissionDaysSet  = new Set<Date>(); // not serialized

        public AeRow(String n) { this.name = n; }
    }

    public class CountVol {
        @AuraEnabled public Integer subs = 0;
        @AuraEnabled public Decimal vol  = 0;
    }

    public class WtdBlock {
        @AuraEnabled public Integer subs = 0;
        @AuraEnabled public Decimal vol  = 0;
        @AuraEnabled public List<Integer> days = new List<Integer>{0,0,0,0,0,0};
    }

    public class FundedBlock {
        @AuraEnabled public Integer count = 0;
        @AuraEnabled public Decimal vol   = 0;
    }

    public class TeamGoals {
        @AuraEnabled public Integer mtdSubsGoal;
        @AuraEnabled public Decimal mtdVolGoal;
        @AuraEnabled public Decimal mtdFundedGoal;
    }
}
