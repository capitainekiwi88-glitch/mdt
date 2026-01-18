import React, { useEffect, useState } from "react";
import { fetchNui } from "../../utils/fetchNui";
import type { AccessRequest, Department } from "../../types";

const AccessRequests: React.FC = () => {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await fetchNui<AccessRequest[]>("getAccessRequests");
      setRequests(data || []);
    } catch (error) {
      console.error("Error loading access requests:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewRequest = async (requestId: string, status: "approved" | "rejected", notes?: string) => {
    try {
      await fetchNui("reviewAccessRequest", { id: requestId, status, notes });
      loadRequests();
    } catch (error) {
      console.error("Error reviewing request:", error);
    }
  };

  const departmentLabels: Record<Department, string> = {
    lspd: "LSPD",
    fib: "FIB",
    lsfd: "LSFD",
    lsdph: "LSDPH",
    gov: "Gouvernement",
    admin: "Admin"
  };

  const pendingRequests = requests.filter((r) => r.status === "pending");
  const reviewedRequests = requests.filter((r) => r.status !== "pending");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-neutral-400">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-2">Gestion des demandes d'accès</h2>
        <p className="text-neutral-400 text-sm">
          {pendingRequests.length} demande(s) en attente • {reviewedRequests.length} demande(s) traitées
        </p>
      </div>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-white mb-4">Demandes en attente</h3>
          <div className="space-y-3">
            {pendingRequests.map((request) => (
              <div
                key={request.id}
                className="bg-neutral-800 border border-neutral-700 rounded-lg p-6"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="text-white font-medium text-lg">{request.fullName}</div>
                    <div className="text-neutral-400 text-sm mt-1">
                      {request.username} • {departmentLabels[request.targetDepartment]}
                    </div>
                    {request.reason && (
                      <div className="text-neutral-300 text-sm mt-2 p-2 bg-neutral-900 rounded">
                        {request.reason}
                      </div>
                    )}
                  </div>
                  <span className="bg-yellow-900/30 text-yellow-400 px-3 py-1 rounded text-xs font-bold border border-yellow-900/50">
                    EN ATTENTE
                  </span>
                </div>

                <div className="text-neutral-500 text-xs mb-4">
                  Demande effectuée le {new Date(request.requestDate).toLocaleString()}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleReviewRequest(request.id, "approved")}
                    className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded text-sm font-medium transition"
                  >
                    Approuver
                  </button>
                  <button
                    onClick={() => handleReviewRequest(request.id, "rejected")}
                    className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded text-sm font-medium transition"
                  >
                    Rejeter
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviewed Requests */}
      {reviewedRequests.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-white mb-4">Demandes traitées</h3>
          <div className="space-y-3">
            {reviewedRequests.map((request) => (
              <div
                key={request.id}
                className="bg-neutral-800 border border-neutral-700 rounded-lg p-6"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="text-white font-medium">{request.fullName}</div>
                    <div className="text-neutral-400 text-sm mt-1">
                      {request.username} • {departmentLabels[request.targetDepartment]}
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-bold border ${
                      request.status === "approved"
                        ? "bg-green-900/30 text-green-400 border-green-900/50"
                        : "bg-red-900/30 text-red-400 border-red-900/50"
                    }`}
                  >
                    {request.status === "approved" ? "APPROUVÉ" : "REJETÉ"}
                  </span>
                </div>

                <div className="text-neutral-500 text-xs">
                  {request.reviewedDate && (
                    <>
                      Traité le {new Date(request.reviewedDate).toLocaleString()}
                      {request.reviewedBy && ` par ${request.reviewedBy}`}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {requests.length === 0 && (
        <div className="text-center py-12 text-neutral-500">
          <svg className="w-16 h-16 mx-auto mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p>Aucune demande d'accès</p>
        </div>
      )}
    </div>
  );
};

export default AccessRequests;
