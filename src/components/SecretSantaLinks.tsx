import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle,
  DownloadSimple,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { CopyButton } from "./CopyButton";
import { generateAssignmentLink, generateCSV } from "../utils/links";
import { Participant } from "../types";
import {
  GeneratedPairs,
  generateGenerationHash,
} from "../utils/generatePairs";
import {
  buildWhatsAppAssignmentUrl,
  getGiftSuggestionsUrl,
  normalizeWhatsAppPhone,
} from "../utils/whatsapp";
import { useLocalStorage } from "../hooks/useLocalStorage";

interface SecretSantaLinksProps {
  assignments: GeneratedPairs;
  instructions?: string;
  participants: Record<string, Participant>;
  onGeneratePairs: () => void;
}

interface PairingEntry {
  key: string;
  giverName: string;
  giverPhone?: string;
  receiverName: string;
  receiverHint?: string;
}

interface StoredSentState {
  signature: string;
  sentKeys: Record<string, boolean>;
}

export function SecretSantaLinks({
  assignments,
  instructions,
  participants,
  onGeneratePairs,
}: SecretSantaLinksProps) {
  const { t } = useTranslation();
  const [secretLinks, setSecretLinks] = useState<Record<string, string>>({});

  const currentHash = generateGenerationHash(participants);
  const hasChanged = currentHash !== assignments.hash;

  const drawSignature = useMemo(
    () =>
      JSON.stringify(
        assignments.pairings.map((p) => [
          p.giver.id || p.giver.name,
          p.receiver.id || p.receiver.name,
        ])
      ),
    [assignments.pairings]
  );

  const [sentState, setSentState] = useLocalStorage<StoredSentState>(
    "secretSantaSentStatus",
    { signature: drawSignature, sentKeys: {} }
  );

  const activeSentKeys =
    sentState.signature === drawSignature ? sentState.sentKeys : {};

  const adjustedPairings = useMemo<PairingEntry[]>(() => {
    const list = assignments.pairings.map(({ giver, receiver }) => ({
      key: giver.id || giver.name,
      giverName: participants[giver.id]?.name ?? giver.name,
      giverPhone: participants[giver.id]?.phone,
      receiverName: participants[receiver.id]?.name ?? receiver.name,
      receiverHint: participants[receiver.id]?.hint,
    }));

    list.sort((a, b) => a.giverName.localeCompare(b.giverName));
    return list;
  }, [assignments.pairings, participants]);

  // Pré-gera os links criptografados para permitir abrir o WhatsApp via link nativo (sem bloqueio de pop-up)
  useEffect(() => {
    let cancelled = false;

    async function buildAllLinks() {
      const entries = await Promise.all(
        adjustedPairings.map(async (item) => {
          const url = await generateAssignmentLink(
            item.giverName,
            item.receiverName,
            item.receiverHint,
            instructions
          );
          return [item.key, url] as const;
        })
      );

      if (!cancelled) {
        setSecretLinks(Object.fromEntries(entries));
      }
    }

    buildAllLinks();

    return () => {
      cancelled = true;
    };
  }, [adjustedPairings, instructions]);

  const markAsSent = (key: string) => {
    setSentState((prev) => {
      const currentMap =
        prev.signature === drawSignature ? prev.sentKeys : {};
      return {
        signature: drawSignature,
        sentKeys: {
          ...currentMap,
          [key]: true,
        },
      };
    });
  };

  const clearSentMarks = () => {
    setSentState({ signature: drawSignature, sentKeys: {} });
  };

  const handleExportCSV = () => {
    const csvContent = generateCSV(
      adjustedPairings.map((item) => [item.giverName, item.receiverName])
    );
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "secret-santa-assignments.csv";
    a.click();

    window.URL.revokeObjectURL(url);
  };

  const sentCount = adjustedPairings.filter(
    (item) => activeSentKeys[item.key]
  ).length;

  return (
    <>
      {hasChanged && (
        <div className="mb-2 p-3 bg-yellow-100 border border-yellow-400 text-yellow-800 rounded">
          <p className="text-sm">{t("links.warningParticipantsChanged")}</p>
          <button
            className="mt-2 w-full px-2 py-1 bg-yellow-700/40 rounded hover:bg-yellow-700/50 text-center text-white text-xs"
            onClick={onGeneratePairs}
          >
            {t("links.resetAssignments")}
          </button>
        </div>
      )}

      <div className="p-4 bg-gray-50 rounded-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm text-gray-600 text-balance">
              {t("links.shareInstructions")}
            </p>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span>
                {t("links.sentProgress", {
                  sent: sentCount,
                  total: adjustedPairings.length,
                })}
              </span>
              {sentCount > 0 && (
                <button
                  type="button"
                  onClick={clearSentMarks}
                  className="text-blue-600 hover:underline"
                >
                  {t("links.clearSentStatus")}
                </button>
              )}
            </div>
          </div>

          <button
            onClick={handleExportCSV}
            className="p-2 bg-gray-700 text-white text-xs sm:text-sm rounded hover:bg-gray-800 flex flex-none items-center justify-center gap-1.5"
          >
            <DownloadSimple size={18} weight="bold" />
            {t("links.exportCSV")}
          </button>
        </div>

        <div className="divide-y divide-gray-200 border-t border-gray-200">
          {adjustedPairings.map((item) => {
            const secretLink = secretLinks[item.key];
            const isSent = Boolean(activeSentKeys[item.key]);
            const hasDirectPhone = Boolean(
              normalizeWhatsAppPhone(item.giverPhone)
            );
            const whatsappHref = secretLink
              ? buildWhatsAppAssignmentUrl({
                  giverName: item.giverName,
                  secretLink,
                  phone: item.giverPhone,
                  fixedRulesText: instructions,
                  suggestionsUrl: getGiftSuggestionsUrl(item.giverName),
                })
              : undefined;

            return (
              <div
                key={item.key}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-gray-800 truncate">
                      {item.giverName}
                    </span>
                    {isSent && (
                      <span
                        title={t("links.sentWhatsApp")}
                        className="inline-flex shrink-0"
                      >
                        <CheckCircle
                          size={16}
                          weight="fill"
                          className="text-emerald-600"
                        />
                      </span>
                    )}
                  </div>
                  {item.giverPhone?.trim() && (
                    <span className="block text-xs text-gray-500">
                      {item.giverPhone.trim()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={whatsappHref ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!whatsappHref) {
                        e.preventDefault();
                        return;
                      }
                      markAsSent(item.key);
                    }}
                    title={
                      hasDirectPhone
                        ? t("links.sendWhatsAppDirectTitle", {
                            phone: item.giverPhone,
                          })
                        : t("links.sendWhatsAppPickContactTitle", {
                            name: item.giverName,
                          })
                    }
                    className={`flex-1 sm:flex-initial px-3 py-2 rounded text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      !whatsappHref
                        ? "bg-gray-300 text-gray-500 cursor-wait"
                        : isSent
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    <WhatsappLogo size={18} weight="fill" />
                    <span>
                      {isSent
                        ? t("links.sentWhatsApp")
                        : t("links.sendWhatsApp")}
                    </span>
                  </a>

                  <CopyButton
                    textToCopy={() => {
                      markAsSent(item.key);
                      if (secretLink) {
                        return Promise.resolve(secretLink);
                      }
                      return generateAssignmentLink(
                        item.giverName,
                        item.receiverName,
                        item.receiverHint,
                        instructions
                      );
                    }}
                    className="px-3 py-2 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 flex items-center justify-center gap-1.5"
                  >
                    {t("links.copyShort")}
                  </CopyButton>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
