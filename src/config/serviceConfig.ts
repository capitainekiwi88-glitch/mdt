import type { Department } from "../types";

export interface ServiceConfig {
  name: string;
  shortName: string;
  icon: string;
  iconLetter: string;
  primaryColor: string;
  secondaryColor: string;
  brandName: string;
}

export const serviceConfigs: Record<Department, ServiceConfig> = {
  lspd: {
    name: "Los Santos Police Department",
    shortName: "LSPD",
    icon: "🚔",
    iconLetter: "L",
    primaryColor: "blue",
    secondaryColor: "blue-500",
    brandName: "LSPDWare"
  },
  fib: {
    name: "Federal Investigation Bureau",
    shortName: "FIB",
    icon: "🕵️",
    iconLetter: "F",
    primaryColor: "purple",
    secondaryColor: "purple-500",
    brandName: "FIB Intelligence"
  },
  lsfd: {
    name: "Los Santos Fire Department",
    shortName: "LSFD",
    icon: "🚒",
    iconLetter: "F",
    primaryColor: "red",
    secondaryColor: "red-500",
    brandName: "LSFD Command"
  },
  lsdph: {
    name: "Department of Public Health",
    shortName: "LSDPH",
    icon: "🏥",
    iconLetter: "H",
    primaryColor: "green",
    secondaryColor: "green-500",
    brandName: "Health Network"
  },
  gov: {
    name: "Gouvernement de Los Santos",
    shortName: "GOV",
    icon: "🏛️",
    iconLetter: "G",
    primaryColor: "yellow",
    secondaryColor: "yellow-500",
    brandName: "City Services"
  },
  admin: {
    name: "Administration",
    shortName: "ADMIN",
    icon: "⚙️",
    iconLetter: "A",
    primaryColor: "gray",
    secondaryColor: "gray-500",
    brandName: "MDT Admin"
  }
};
