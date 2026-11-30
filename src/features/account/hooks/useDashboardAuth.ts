import { useState, useEffect } from "react";
import { UserRole, ProfileType } from "@/services/api/contracts";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";

export const useDashboardAuth = () => {
  const [role, setRole] = useState<UserRole>(store.currentUser?.role || "CLIENT");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(store.isLoggedIn);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isActivationModalOpen, setIsActivationModalOpen] = useState(false);
  const [activationInitialProfile, setActivationInitialProfile] = useState<ProfileType | undefined>(undefined);

  useEffect(() => {
    setIsLoggedIn(store.isLoggedIn);
    setRole(store.currentUser?.role || "CLIENT");

    const unsubRole = eventBus.subscribe(EVENTS.ROLE_CHANGED, (newRole) => {
      setIsLoggedIn(store.isLoggedIn);
      setRole(newRole as UserRole);
    });
    const unsubProfile = eventBus.subscribe("PROFILE_SWITCHED", (newProfile) => {
      setIsLoggedIn(store.isLoggedIn);
      setRole(newProfile as UserRole);
    });
    const unsubToggle = eventBus.subscribe("TOGGLE_DASHBOARD_SIDEBAR", () => {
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
