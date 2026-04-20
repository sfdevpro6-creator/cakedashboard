@IsTest
private class CakeTPOLeaderboardControllerTest {

    // Helper: create two AE users and seed opportunities across Today / WTD / MTD
    // buckets plus a funded record, so every code path in getLeaderboard() gets hit.
    private static Map<String, User> seedUsers() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Standard User' LIMIT 1];
        User ae1 = new User(
            FirstName = 'Andre', LastName = 'TestAE1',
            Username = 'andre.ae1.' + Datetime.now().getTime() + '@caketest.example',
            Email = 'andre@caketest.example', Alias = 'andre',
            TimeZoneSidKey = 'America/Los_Angeles', LocaleSidKey = 'en_US',
            EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US',
            ProfileId = p.Id
        );
        User ae2 = new User(
            FirstName = 'Michael', LastName = 'TestAE2',
            Username = 'michael.ae2.' + Datetime.now().getTime() + '@caketest.example',
            Email = 'michael@caketest.example', Alias = 'michl',
            TimeZoneSidKey = 'America/Los_Angeles', LocaleSidKey = 'en_US',
            EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US',
            ProfileId = p.Id
        );
        insert new List<User>{ ae1, ae2 };
        return new Map<String, User>{ 'ae1' => ae1, 'ae2' => ae2 };
    }

    // Build an Opportunity for a given owner, submitted on a given date.
    // Uses dynamic SObject assignment so the compile-time field references in
    // the controller (SUBMITTED_DATE_FIELD / FUNDED_DATE_FIELD) don't force
    // this test to hard-code shop-specific field names.
    private static Opportunity buildOpp(Id ownerId, Date submittedOn, Date fundedOn, Decimal amount, String stage) {
        Opportunity o = new Opportunity(
            Name = 'Test Loan ' + Crypto.getRandomInteger(),
            StageName = stage,
            CloseDate = Date.today().addDays(30),
            Amount = amount,
            OwnerId = ownerId
        );
        // Only set custom date fields if they exist on this org's schema.
        Map<String, Schema.SObjectField> fields = Schema.SObjectType.Opportunity.fields.getMap();
        if (submittedOn != null && fields.containsKey('submitted_date__c')) {
            o.put('Submitted_Date__c', submittedOn);
        }
        if (fundedOn != null && fields.containsKey('funded_date__c')) {
            o.put('Funded_Date__c', fundedOn);
        }
        return o;
    }

    @IsTest
    static void returnsShapedPayloadForActiveReps() {
        Map<String, User> users = seedUsers();
        Id ae1Id = users.get('ae1').Id;
        Id ae2Id = users.get('ae2').Id;

        Date today      = Date.today();
        Date yesterday  = today.addDays(-1);
        Date monthStart = today.toStartOfMonth();

        List<Opportunity> opps = new List<Opportunity>{
            // AE1: today + yesterday streak, one funded MTD
            buildOpp(ae1Id, today,     null, 500000,  'Submitted'),
            buildOpp(ae1Id, yesterday, null, 750000,  'Submitted'),
            buildOpp(ae1Id, null, monthStart, 600000, 'Funded'),
            // AE2: only MTD submission, no streak today
            buildOpp(ae2Id, today.addDays(-10), null, 900000, 'Submitted'),
            // Excluded stage — should NOT appear in counts
            buildOpp(ae1Id, today, null, 9999999, 'Closed Lost')
        };

        // Only insert if the custom fields actually exist; otherwise the
        // controller's dynamic SOQL will still run but return empty results.
        Map<String, Schema.SObjectField> fieldMap = Schema.SObjectType.Opportunity.fields.getMap();
        Boolean hasCustomFields = fieldMap.containsKey('submitted_date__c')
                                && fieldMap.containsKey('funded_date__c');
        if (hasCustomFields) insert opps;

        Test.startTest();
        System.runAs(users.get('ae1')) {
            CakeTPOLeaderboardController.LeaderboardDto dto =
                CakeTPOLeaderboardController.getLeaderboard();

            System.assertNotEquals(null, dto, 'DTO should never be null');
            System.assertNotEquals(null, dto.aes, 'AE list should be initialized');
            System.assertNotEquals(null, dto.teamGoals, 'Team goals should be initialized');
            System.assertNotEquals(null, dto.refreshedAt, 'Timestamp should be set');

            // Team goals fall back to defaults if no Cake_Team_Goals__mdt exists.
            System.assert(dto.teamGoals.mtdSubsGoal > 0, 'Team subs goal should have a value');
            System.assert(dto.teamGoals.mtdVolGoal > 0,  'Team volume goal should have a value');
        }
        Test.stopTest();
    }

    @IsTest
    static void handlesEmptyOrgGracefully() {
        // No opportunities, no users besides the running user.
        Test.startTest();
        CakeTPOLeaderboardController.LeaderboardDto dto =
            CakeTPOLeaderboardController.getLeaderboard();
        Test.stopTest();

        System.assertNotEquals(null, dto);
        System.assertNotEquals(null, dto.aes, 'AE list should be an empty list, not null');
        System.assertNotEquals(null, dto.teamGoals, 'Team goals should fall back to defaults');
    }

    @IsTest
    static void dtoShapeMatchesReactContract() {
        // Smoke test: ensure every nested block is non-null so the React app
        // doesn't blow up on `x.today.subs` etc.
        CakeTPOLeaderboardController.AeRow row = new CakeTPOLeaderboardController.AeRow('Test Rep');
        System.assertNotEquals(null, row.today,  'today block required');
        System.assertNotEquals(null, row.wtd,    'wtd block required');
        System.assertNotEquals(null, row.mtd,    'mtd block required');
        System.assertNotEquals(null, row.funded, 'funded block required');
        System.assertEquals(6, row.wtd.days.size(), 'WTD days must be a 6-slot array (Mon-Sat)');
        System.assertEquals(0, row.today.subs);
        System.assertEquals(0, row.funded.count);
    }
}
