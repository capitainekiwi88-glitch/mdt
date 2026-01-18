import React, { useState } from "react";
import { Modal, Button, Badge } from "../ui";
import { Tabs, TabPanel } from "../ui/Tabs";
import type { Report, MedicalReport, AdministrativeReport } from "../../types";
import { formatDate, formatRelativeTime } from "../../utils/dateUtils";
import { useToastContext } from "../../contexts/ToastContext";

interface ReportViewerProps {
  report: Report;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const ReportViewer: React.FC<ReportViewerProps> = ({
  report,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  const { success } = useToastContext();
  const [activeTab, setActiveTab] = useState("details");

  const getReportTypeLabel = () => {
    switch (report.type) {
      case "arrest":
        return "Rapport d'arrestation";
      case "incident":
        return "Rapport d'incident";
      case "complaint":
        return "Dossier de plainte";
      case "case_file":
        return "Dossier d'enquête";
      case "medical":
        return "Rapport médical";
      case "administrative":
        return "Document administratif";
      default:
        return "Rapport";
    }
  };

  const getStatusBadge = () => {
    const status = report.status;
    if (!status) return null;

    const variants: Record<string, "success" | "error" | "warning" | "info"> = {
      active: "success",
      open: "success",
      pending: "warning",
      closed: "error",
      completed: "success",
      resolved: "success",
      dismissed: "error",
      expired: "error",
      rejected: "error",
    };

    return (
      <Badge variant={variants[status] || "default"} size="md">
        {status}
      </Badge>
    );
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(report.id);
    success("ID copié dans le presse-papiers");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={getReportTypeLabel()}
      size="xl"
      className="max-h-[90vh]"
    >
      <Tabs
        items={[
          { id: "details", label: "Détails" },
          { id: "entities", label: "Entités liées", badge: report.linkedEntities?.length || 0 },
          { id: "evidence", label: "Preuves", badge: report.evidence?.length || 0 },
        ]}
        defaultTab="details"
        onChange={setActiveTab}
      >
        <TabPanel id="details">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-neutral-700">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">{report.title}</h3>
                <div className="flex items-center gap-3 flex-wrap">
                  {getStatusBadge()}
                  <Badge variant="info" size="sm">
                    {report.type}
                  </Badge>
                  <button
                    onClick={handleCopyId}
                    className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    {report.id}
                  </button>
                </div>
              </div>
            </div>

            {/* Report-specific content */}
            {report.type === "medical" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Patient</label>
                  <p className="text-white">{(report as MedicalReport).patientName}</p>
                </div>
                <div>
                  <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Date de consultation</label>
                  <p className="text-white">{formatDate((report as MedicalReport).visitDate, "short")}</p>
                </div>
                {(report as MedicalReport).diagnosis && (
                  <div className="col-span-2">
                    <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Diagnostic</label>
                    <p className="text-white">{(report as MedicalReport).diagnosis}</p>
                  </div>
                )}
              </div>
            )}

            {report.type === "administrative" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Citoyen</label>
                  <p className="text-white">{(report as AdministrativeReport).citizenName}</p>
                </div>
                <div>
                  <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Type de document</label>
                  <p className="text-white capitalize">{(report as AdministrativeReport).documentType}</p>
                </div>
              </div>
            )}

            {/* Common fields */}
            <div>
              <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Description</label>
              <p className="text-white whitespace-pre-wrap">{report.description || "Aucune description"}</p>
            </div>

            {report.location && (
              <div>
                <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Localisation</label>
                <p className="text-white">{report.location}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-700">
              <div>
                <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Créé le</label>
                <p className="text-white">{formatDate(report.createdAt, "datetime")}</p>
                <p className="text-neutral-400 text-xs mt-1">{formatRelativeTime(report.createdAt)}</p>
              </div>
              <div>
                <label className="text-neutral-400 text-xs uppercase font-bold mb-1 block">Modifié le</label>
                <p className="text-white">{formatDate(report.updatedAt, "datetime")}</p>
                <p className="text-neutral-400 text-xs mt-1">{formatRelativeTime(report.updatedAt)}</p>
              </div>
            </div>
          </div>
        </TabPanel>

        <TabPanel id="entities">
          <div className="space-y-3">
            {report.linkedEntities && report.linkedEntities.length > 0 ? (
              report.linkedEntities.map((entity, index) => (
                <div
                  key={index}
                  className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-white font-medium">{entity.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="info" size="sm">
                        {entity.type}
                      </Badge>
                      <span className="text-neutral-400 text-sm">{entity.role}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-neutral-400 text-center py-8">Aucune entité liée</p>
            )}
          </div>
        </TabPanel>

        <TabPanel id="evidence">
          <div className="space-y-3">
            {report.evidence && report.evidence.length > 0 ? (
              report.evidence.map((item) => (
                <div
                  key={item.id}
                  className="bg-neutral-800 border border-neutral-700 rounded-lg p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">
                      {item.type === "image" ? "🖼️" : item.type === "document" ? "📄" : "📝"}
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-medium">{item.title}</p>
                      <p className="text-neutral-400 text-xs mt-1">
                        Par {item.uploadedBy} • {formatDate(item.uploadedAt, "short")}
                      </p>
                      {item.type === "note" && (
                        <p className="text-neutral-300 text-sm mt-2">{item.content}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-neutral-400 text-center py-8">Aucune preuve</p>
            )}
          </div>
        </TabPanel>
      </Tabs>

      {/* Actions */}
      <div className="flex items-center justify-between pt-6 mt-6 border-t border-neutral-700">
        <div className="text-sm text-neutral-400">
          Créé par {report.reportingOfficer || report.attendingPhysician || report.issuingOfficer}
        </div>
        <div className="flex gap-2">
          {canEdit && onEdit && (
            <Button onClick={onEdit} variant="outline" size="sm">
              Modifier
            </Button>
          )}
          {canDelete && onDelete && (
            <Button onClick={onDelete} variant="outline" color="danger" size="sm">
              Supprimer
            </Button>
          )}
          <Button onClick={onClose} variant="outline" size="sm">
            Fermer
          </Button>
        </div>
      </div>
    </Modal>
  );
};
