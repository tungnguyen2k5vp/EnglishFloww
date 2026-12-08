package com.englishflow.mobile;

import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/** Pure local-calendar rules shared by the receiver and its runnable boundary check. */
final class ReminderSchedule {
    static boolean valid(String start, String end) {
        return start != null && end != null && start.matches("(?:[01]\\d|2[0-3]):[0-5]\\d")
            && end.matches("(?:[01]\\d|2[0-3]):[0-5]\\d") && start.compareTo(end) < 0;
    }
    static long next(long now, String start, ZoneId zone) {
        ZonedDateTime current = Instant.ofEpochMilli(now).atZone(zone);
        ZonedDateTime candidate = current.toLocalDate().atTime(LocalTime.parse(start)).atZone(zone);
        if (candidate.toInstant().toEpochMilli() <= now) candidate = current.toLocalDate().plusDays(1).atTime(LocalTime.parse(start)).atZone(zone);
        return candidate.toInstant().toEpochMilli();
    }
    static boolean within(long now, String start, String end, ZoneId zone) {
        LocalTime current = Instant.ofEpochMilli(now).atZone(zone).toLocalTime();
        return !current.isBefore(LocalTime.parse(start)) && current.isBefore(LocalTime.parse(end));
    }
    static String day(long now, ZoneId zone) { return Instant.ofEpochMilli(now).atZone(zone).toLocalDate().toString(); }
    private ReminderSchedule() { }
}
