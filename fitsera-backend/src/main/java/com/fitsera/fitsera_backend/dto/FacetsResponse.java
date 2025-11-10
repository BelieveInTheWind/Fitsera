package com.fitsera.fitsera_backend.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FacetsResponse {
    private List<String> brands;
    private List<FacetCategory> categories;
    private List<String> colors;
}
