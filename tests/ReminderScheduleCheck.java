package com.englishflow.mobile;

import java.time.Instant;
import java.time.ZoneId;

public final class ReminderScheduleCheck {
    public static void main(String[] args) {
        ZoneId utc=ZoneId.of("UTC"), newYork=ZoneId.of("America/New_York");
        assert ReminderSchedule.valid("08:30","21:00");
        assert !ReminderSchedule.valid("8:30","21:00");
        assert !ReminderSchedule.valid("08:60","21:00");
        assert !ReminderSchedule.valid("24:00","24:01");
        assert !ReminderSchedule.valid("21:00","08:30");
        assert !ReminderSchedule.valid("08:30","08:30");
        long before=Instant.parse("2026-12-07T08:29:00Z").toEpochMilli();
        long start=Instant.parse("2026-12-07T08:30:00Z").toEpochMilli();
        assert ReminderSchedule.next(before,"08:30",utc)==start;
        assert ReminderSchedule.next(start,"08:30",utc)==Instant.parse("2026-12-08T08:30:00Z").toEpochMilli();
        assert !ReminderSchedule.within(before,"08:30","09:00",utc);
        assert ReminderSchedule.within(start,"08:30","09:00",utc);
        assert !ReminderSchedule.within(Instant.parse("2026-12-07T09:00:00Z").toEpochMilli(),"08:30","09:00",utc);
        long beforeDst=Instant.parse("2026-03-07T14:00:00Z").toEpochMilli();
        assert ReminderSchedule.next(beforeDst,"09:00",newYork)==Instant.parse("2026-03-08T13:00:00Z").toEpochMilli() : "daily local alarm follows DST instead of adding 24 hours";
        assert ReminderSchedule.day(Instant.parse("2026-12-07T01:00:00Z").toEpochMilli(),newYork).equals("2026-12-06");
        System.out.println("Reminder schedule checks passed: validation, inclusive/exclusive window, next day, DST and local dedupe date.");
    }
}
