import { useState, useEffect } from "react";
import { getSession, on } from "@/shared/shell";
import { UserRole, ProfileType } from "@/services/api/contracts";

export const useDashboardAuth = () => {
  const [role, setRole] = useState<UserRole>(getSession().user?.role || "CLIENT");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(getSession().isLoggedIn);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isActivationModalOpen, setIsActivationModalOpen] = useState(false);
  const [activationInitialProfile, setActivationInitialProfile] = useState<ProfileType | undefined>(undefined);

  useEffect(() => {
    setIsLoggedIn(getSession().isLoggedIn);
    setRole(getSession().user?.role || "CLIENT");

    const unsubRole = on("ROLE_CHANGED", (newRole) => {
      setIsLoggedIn(getSession().isLoggedIn);
      setRole(newRole as UserRole);
    });
    const unsubProfile = on("PROFILE_SWITCHED", (newProfile) => {
      setIsLoggedIn(getSession().isLoggedIn);
      setRole(newProfile as UserRole);
    });
    const unsubToggle = on("TOGGLE_DASHBOARD_SIDEBAR", () => {
      setMobileDrawerOpen((prev) => !prev);
    });
    return () => {
      unsubRole();
      unsubProfile();
      unsubToggle();
    };
  }, []);

  const handleOpenActivationModal = (initialProfile?: ProfileType) => {
    setActivationInitialProfile(initialProfile);
    setIsActivationModalOpen(true);
  };

  return {
    role,
    isLoggedIn,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    isActivationModalOpen,
    setIsActivationModalOpen,
    activationInitialProfile,
    handleOpenActivationModal,
  };
};
