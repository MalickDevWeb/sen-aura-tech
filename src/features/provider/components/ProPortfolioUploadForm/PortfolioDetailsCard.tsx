/** Détails de la prestation : intitulé, zone, tarif, durée, garantie, description. */
import React from "react";
import { Card, Input, Textarea } from "@/shared/ui";
import type { PortfolioFormState } from "./usePortfolioUploadForm";

export const PortfolioDetailsCard: React.FC<{ f: PortfolioFormState }> = ({ f }) => {
  const {
    title,
    setTitle,
    location,
    setLocation,
    estimatedCostFCFA,
    setEstimatedCostFCFA,
    executionTime,
    setExecutionTime,
    guaranteePeriod,
    setGuaranteePeriod,
    description,
    setDescription,
    errors,
    clearError,
  } = f;
  return (
    <Card as="section" padding="lg" className="space-y-4">
      <h3 className="text-[16px] font-bold text-navy-900">Détails de la prestation</h3>
      <Input
        label="Intitulé"
        name="title"
        required
        value={title}
        error={errors.title}
        onChange={(e) => {
          setTitle(e.target.value);
          clearError("title");
        }}
        maxLength={120}
        placeholder="Ex : Installation kit solaire 5 kVA hybride"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Zone d'intervention"
          name="location"
          required
          value={location}
          error={errors.location}
          onChange={(e) => {
            setLocation(e.target.value);
            clearError("location");
          }}
          maxLength={120}
          placeholder="Ex : Dakar, Thiès"
        />
        <Input
          label="Tarif indicatif (FCFA)"
          name="estimatedCostFCFA"
          type="number"
          inputMode="numeric"
          min={0}
          step={1000}
          value={estimatedCostFCFA}
          error={errors.estimatedCostFCFA}
          onChange={(e) => {
            setEstimatedCostFCFA(e.target.value);
            clearError("estimatedCostFCFA");
          }}
          hint="Laisser vide pour « Sur devis »"
        />
        <Input
          label="Durée d'exécution"
          name="executionTime"
          value={executionTime}
          error={errors.executionTime}
          onChange={(e) => {
            setExecutionTime(e.target.value);
            clearError("executionTime");
          }}
          maxLength={60}
          placeholder="Ex : 2 jours"
        />
        <Input
          label="Garantie"
          name="guaranteePeriod"
          value={guaranteePeriod}
          error={errors.guaranteePeriod}
          onChange={(e) => {
            setGuaranteePeriod(e.target.value);
            clearError("guaranteePeriod");
          }}
          maxLength={60}
          placeholder="Ex : 12 mois main d'œuvre"
        />
      </div>
      <Textarea
        label="Description des travaux"
        name="description"
        rows={4}
        value={description}
        error={errors.description}
        onChange={(e) => {
          setDescription(e.target.value);
          clearError("description");
        }}
        maxLength={2000}
        placeholder="Étapes du chantier, matériels installés, résultat pour le client…"
      />
    </Card>
  );
};
