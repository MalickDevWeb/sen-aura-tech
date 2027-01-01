import React from "react";
import {
  INTELLIGENCE_DISCOVERY_CITIES,
  INTELLIGENCE_DISCOVERY_DEPARTMENTS,
  INTELLIGENCE_DISCOVERY_SCOPE,
} from "@/services/api/contract/domains/intelligence";
import { Select } from "@/shared/ui";

type Department = keyof typeof INTELLIGENCE_DISCOVERY_DEPARTMENTS;

interface Props {
  department: Department;
  city: (typeof INTELLIGENCE_DISCOVERY_CITIES)[number];
  onDepartmentChange: (department: Department) => void;
  onCityChange: (city: (typeof INTELLIGENCE_DISCOVERY_CITIES)[number]) => void;
}

const DEPARTMENT_OPTIONS = Object.keys(INTELLIGENCE_DISCOVERY_DEPARTMENTS).map((value) => ({
  value,
  label: value,
}));

export const ProspectDiscoveryScopeFields: React.FC<Props> = ({
  department,
  city,
  onDepartmentChange,
  onCityChange,
}) => (
  <>
    <Select
      label="Région"
      value={INTELLIGENCE_DISCOVERY_SCOPE.region}
      options={[{ value: INTELLIGENCE_DISCOVERY_SCOPE.region, label: INTELLIGENCE_DISCOVERY_SCOPE.region }]}
      disabled
    />
    <Select
      label="Département"
      value={department}
      options={DEPARTMENT_OPTIONS}
      onChange={(event) => onDepartmentChange(event.target.value as Department)}
    />
    <Select
      label="Ville"
      value={city}
      options={INTELLIGENCE_DISCOVERY_DEPARTMENTS[department].map((value) => ({ value, label: value }))}
      onChange={(event) => onCityChange(event.target.value as (typeof INTELLIGENCE_DISCOVERY_CITIES)[number])}
    />
  </>
);
