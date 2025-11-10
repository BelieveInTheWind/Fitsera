package com.fitsera.fitsera_backend.dto;

import java.time.LocalDate;

public class BookingRangeResponse {
    private LocalDate startDate;
    private LocalDate endDate;

    public BookingRangeResponse() {}

    public BookingRangeResponse(LocalDate startDate, LocalDate endDate) {
        this.startDate = startDate;
        this.endDate = endDate;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }
}
