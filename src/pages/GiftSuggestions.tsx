import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PostCard } from "../components/PostCard";
import { PageTransition } from "../components/PageTransition";
import { Layout } from "../components/Layout";
import { MenuItem } from "../components/SideMenu";
import { GiftSuggestionModal } from "../components/GiftSuggestionModal";
import {
  createGiftSuggestion,
  deleteGiftSuggestion,
  fetchGiftSuggestions,
  getAppsScriptUrl,
  hasDefaultAppsScriptUrl,
  hasWriteSupport,
  setCustomAppsScriptUrl,
  updateGiftSuggestion,
} from "../utils/googleSheets";
import { GiftSuggestion, GiftSuggestionInput, Participant } from "../types";
import {
  ArrowLeft,
  ArrowsClockwise,
  Gear,
  Gift,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  ShoppingCart,
  Trash,
  User,
  WarningCircle,
  X,
} from "@phosphor-icons/react";

interface PersonGroup {
  key: string;
  displayName: string;
  items: GiftSuggestion[];
}

function normalizePersonKey(name: string): string {
  return name.trim().toLocaleLowerCase("pt-BR");
}

function getLocalParticipantNames(): string[] {
  try {
    const raw = localStorage.getItem("secretSantaParticipants");
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as Record<string, Participant>;
    return Object.values(parsed)
      .map((p) => p?.name?.trim())
      .filter((name): name is string => Boolean(name));
  } catch {
    return [];
  }
}

export function GiftSuggestions() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [suggestions, setSuggestions] = useState<GiftSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPersonKey, setSelectedPersonKey] = useState<string | null>(
    null
  );

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSuggestion, setEditingSuggestion] =
    useState<GiftSuggestion | null>(null);
  const [defaultPersonForModal, setDefaultPersonForModal] = useState("");

  const [deletingSuggestion, setDeletingSuggestion] =
    useState<GiftSuggestion | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Apps Script URL configuration modal (when DEFAULT_APPS_SCRIPT_URL is empty)
  const [canWrite, setCanWrite] = useState(() => hasWriteSupport());
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [scriptUrlInput, setScriptUrlInput] = useState(() =>
    getAppsScriptUrl()
  );

  const loadSuggestions = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchGiftSuggestions();
      setSuggestions(data);
    } catch (err) {
      console.error("Error fetching gift suggestions:", err);
      setError(t("giftSuggestions.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuggestions();
  }, []);

  // Handle query params (?person=Maria or ?addFor=Felipe)
  const targetPersonParam = searchParams.get("person")?.trim() || "";
  const addForParam = searchParams.get("addFor")?.trim() || "";

  useEffect(() => {
    if (targetPersonParam) {
      setSelectedPersonKey(normalizePersonKey(targetPersonParam));
    }
  }, [targetPersonParam]);

  useEffect(() => {
    if (addForParam) {
      setDefaultPersonForModal(addForParam);
      setEditingSuggestion(null);
      if (hasWriteSupport()) {
        setIsFormOpen(true);
      } else {
        setIsSetupModalOpen(true);
      }
      // Remove addFor from URL so refreshing won't reopen modal
      const next = new URLSearchParams(searchParams);
      next.delete("addFor");
      setSearchParams(next, { replace: true });
    }
  }, [addForParam, searchParams, setSearchParams]);

  // Group all suggestions by person
  const allGroups = useMemo<PersonGroup[]>(() => {
    const map = new Map<string, PersonGroup>();

    for (const item of suggestions) {
      const key = normalizePersonKey(item.person);
      if (!key) {
        continue;
      }
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          key,
          displayName: item.person.trim(),
          items: [item],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, "pt-BR")
    );
  }, [suggestions]);

  // Known names for autocomplete in the modal
  const knownPeople = useMemo(() => {
    const namesMap = new Map<string, string>();
    for (const name of getLocalParticipantNames()) {
      namesMap.set(normalizePersonKey(name), name);
    }
    for (const group of allGroups) {
      namesMap.set(group.key, group.displayName);
    }
    return Array.from(namesMap.values()).sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [allGroups]);

  // Filter groups by selected person chip and search term
  const filteredGroups = useMemo<PersonGroup[]>(() => {
    const normalizedQuery = searchTerm.trim().toLocaleLowerCase("pt-BR");

    return allGroups
      .filter((group) =>
        selectedPersonKey ? group.key === selectedPersonKey : true
      )
      .map((group) => {
        if (!normalizedQuery) {
          return group;
        }
        // If person name matches query, show all their gifts; otherwise filter matching gifts
        if (group.key.includes(normalizedQuery)) {
          return group;
        }
        const matchingItems = group.items.filter(
          (item) =>
            item.gift.toLocaleLowerCase("pt-BR").includes(normalizedQuery) ||
            item.details.toLocaleLowerCase("pt-BR").includes(normalizedQuery)
        );
        return {
          ...group,
          items: matchingItems,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [allGroups, selectedPersonKey, searchTerm]);

  const clearPersonFilter = () => {
    setSelectedPersonKey(null);
    if (searchParams.has("person")) {
      const next = new URLSearchParams(searchParams);
      next.delete("person");
      setSearchParams(next, { replace: true });
    }
  };

  const openAddModal = (personName = "") => {
    if (!canWrite) {
      setDefaultPersonForModal(personName);
      setIsSetupModalOpen(true);
      return;
    }
    setEditingSuggestion(null);
    setDefaultPersonForModal(personName);
    setIsFormOpen(true);
  };

  const openEditModal = (suggestion: GiftSuggestion) => {
    if (!canWrite) {
      setIsSetupModalOpen(true);
      return;
    }
    setEditingSuggestion(suggestion);
    setDefaultPersonForModal("");
    setIsFormOpen(true);
  };

  const openDeleteConfirm = (suggestion: GiftSuggestion) => {
    if (!canWrite) {
      setIsSetupModalOpen(true);
      return;
    }
    setDeleteError(null);
    setDeletingSuggestion(suggestion);
  };

  const handleSaveSuggestion = async (input: GiftSuggestionInput) => {
    if (editingSuggestion) {
      const updated = await updateGiftSuggestion(editingSuggestion.id, input);
      setSuggestions((prev) =>
        prev.map((item) => (item.id === editingSuggestion.id ? updated : item))
      );
    } else {
      const created = await createGiftSuggestion(input);
      setSuggestions((prev) => [...prev, created]);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSuggestion) {
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteGiftSuggestion(deletingSuggestion.id);
      setSuggestions((prev) =>
        prev.filter((item) => item.id !== deletingSuggestion.id)
      );
      setDeletingSuggestion(null);
    } catch (err) {
      console.error("Error deleting gift suggestion:", err);
      setDeleteError(t("giftSuggestions.deleteError"));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveScriptUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomAppsScriptUrl(scriptUrlInput);
    const nowCanWrite = hasWriteSupport();
    setCanWrite(nowCanWrite);
    setIsSetupModalOpen(false);
    await loadSuggestions();
    if (nowCanWrite && defaultPersonForModal) {
      setIsFormOpen(true);
    }
  };

  const menuItems = [
    <MenuItem
      key="backToHome"
      to="/"
      icon={<ArrowLeft className="text-red-700" weight="bold" />}
    >
      {t("giftSuggestions.backToHome")}
    </MenuItem>,
  ];

  // Check if filtering by a specific person from URL who has 0 gifts yet
  const selectedPersonMissing =
    !loading &&
    !error &&
    Boolean(selectedPersonKey) &&
    !allGroups.some((g) => g.key === selectedPersonKey);

  const selectedPersonLabel =
    allGroups.find((g) => g.key === selectedPersonKey)?.displayName ||
    targetPersonParam ||
    "";

  return (
    <>
      <PageTransition>
        <Layout menuItems={menuItems} scrollable>
          <div className="w-full min-w-0">
            <PostCard>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-bold text-red-700 font-['Cherry_Swash'] break-words">
                    {t("giftSuggestions.pageTitle")}
                  </h1>
                  <p className="text-sm sm:text-base text-gray-600 mt-1">
                    {t("giftSuggestions.pageSubtitle")}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={loadSuggestions}
                    disabled={loading}
                    title={t("giftSuggestions.refreshButton")}
                    aria-label={t("giftSuggestions.refreshButton")}
                    className="p-2.5 text-gray-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <ArrowsClockwise
                      size={20}
                      weight="bold"
                      className={loading ? "animate-spin" : ""}
                    />
                  </button>

                  {!hasDefaultAppsScriptUrl() && (
                    <button
                      type="button"
                      onClick={() => {
                        setScriptUrlInput(getAppsScriptUrl());
                        setIsSetupModalOpen(true);
                      }}
                      title={t("giftSuggestions.setupUrlButton")}
                      aria-label={t("giftSuggestions.setupUrlButton")}
                      className="p-2.5 text-gray-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-colors"
                    >
                      <Gear size={20} weight="bold" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      openAddModal(
                        selectedPersonKey ? selectedPersonLabel : ""
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-semibold py-2.5 px-4 rounded-lg shadow-sm hover:shadow transition-all text-sm sm:text-base"
                  >
                    <Plus size={18} weight="bold" />
                    <span>{t("giftSuggestions.addButton")}</span>
                  </button>
                </div>
              </div>

              {/* Pending Apps Script Banner (only shown if write URL is not set yet) */}
              {!canWrite && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <WarningCircle
                      size={22}
                      weight="fill"
                      className="text-amber-600 shrink-0 mt-0.5"
                    />
                    <div className="text-sm text-amber-900">
                      <p className="font-semibold">
                        {t("giftSuggestions.setupBannerTitle")}
                      </p>
                      <p className="text-amber-800 mt-0.5">
                        {t("giftSuggestions.setupBannerDescription")}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setScriptUrlInput(getAppsScriptUrl());
                      setIsSetupModalOpen(true);
                    }}
                    className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
                  >
                    {t("giftSuggestions.setupUrlButton")}
                  </button>
                </div>
              )}

              {/* Search & Person Filter Chips */}
              {!loading && !error && suggestions.length > 0 && (
                <div className="mb-6 space-y-3">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <MagnifyingGlass size={20} className="text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t("giftSuggestions.searchPlaceholder")}
                      className="w-full pl-10 pr-10 py-2.5 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label="Clear search"
                      >
                        <X size={20} />
                      </button>
                    )}
                  </div>

                  {allGroups.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={clearPersonFilter}
                        className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                          selectedPersonKey === null
                            ? "bg-red-700 text-white shadow-sm"
                            : "bg-red-50 text-red-800 hover:bg-red-100 border border-red-200"
                        }`}
                      >
                        {t("giftSuggestions.allFilter")} ({suggestions.length})
                      </button>
                      {allGroups.map((group) => {
                        const isSelected = selectedPersonKey === group.key;
                        return (
                          <button
                            key={group.key}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                clearPersonFilter();
                              } else {
                                setSelectedPersonKey(group.key);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                              isSelected
                                ? "bg-red-700 text-white shadow-sm"
                                : "bg-red-50 text-red-800 hover:bg-red-100 border border-red-200"
                            }`}
                          >
                            {group.displayName} ({group.items.length})
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Loading */}
              {loading && (
                <div className="text-center py-12">
                  <p className="text-lg text-gray-600">
                    {t("giftSuggestions.loading")}
                  </p>
                </div>
              )}

              {/* Error */}
              {error && !loading && (
                <div className="text-center py-10">
                  <p className="text-red-600 mb-4">{error}</p>
                  <button
                    type="button"
                    onClick={loadSuggestions}
                    className="bg-red-700 hover:bg-red-800 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                  >
                    {t("giftSuggestions.retryButton")}
                  </button>
                </div>
              )}

              {/* Empty state when whole sheet has 0 gifts */}
              {!loading &&
                !error &&
                suggestions.length === 0 &&
                !selectedPersonMissing && (
                  <div className="text-center py-12 px-4 bg-red-50/50 border-2 border-dashed border-red-200 rounded-xl">
                    <Gift
                      size={44}
                      weight="duotone"
                      className="mx-auto text-red-400 mb-3"
                    />
                    <p className="text-gray-600 mb-4">
                      {t("giftSuggestions.emptyList")}
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddModal("")}
                      className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-5 rounded-lg transition-colors shadow-sm"
                    >
                      <Plus size={18} weight="bold" />
                      {t("giftSuggestions.addButton")}
                    </button>
                  </div>
                )}

              {/* Empty state when arriving via ?person=X and X hasn't added gifts yet */}
              {selectedPersonMissing && (
                <div className="text-center py-10 px-4 bg-red-50/50 border-2 border-dashed border-red-200 rounded-xl">
                  <User
                    size={40}
                    weight="duotone"
                    className="mx-auto text-red-400 mb-3"
                  />
                  <p className="text-gray-700 font-medium mb-4">
                    {t("giftSuggestions.emptyForPerson", {
                      name: selectedPersonLabel,
                    })}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    {suggestions.length > 0 && (
                      <button
                        type="button"
                        onClick={clearPersonFilter}
                        className="px-4 py-2 bg-white border border-red-200 hover:bg-red-50 text-red-700 font-semibold rounded-lg transition-colors text-sm"
                      >
                        {t("giftSuggestions.showAllPeople")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openAddModal(selectedPersonLabel)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors text-sm"
                    >
                      <Plus size={16} weight="bold" />
                      {t("giftSuggestions.addButton")}
                    </button>
                  </div>
                </div>
              )}

              {/* Grouped Person Cards */}
              {!loading && !error && filteredGroups.length > 0 && (
                <div className="space-y-6">
                  {filteredGroups.map((group) => (
                    <div
                      key={group.key}
                      className="bg-gradient-to-br from-white to-red-50/60 border-2 border-red-200 rounded-xl overflow-hidden shadow-sm"
                    >
                      {/* Person Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-red-50/80 border-b border-red-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-red-700 text-white font-bold flex items-center justify-center shrink-0 uppercase shadow-sm">
                            {group.displayName.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-lg font-bold text-gray-900 truncate">
                              {group.displayName}
                            </h2>
                            <span className="text-xs text-red-700 font-medium">
                              {t("giftSuggestions.giftsCount", {
                                count: group.items.length,
                              })}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openAddModal(group.displayName)}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-green-700 hover:text-green-800 bg-white hover:bg-green-50 border border-green-300 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Plus size={15} weight="bold" />
                          <span>{t("giftSuggestions.addMoreForPerson")}</span>
                        </button>
                      </div>

                      {/* Gifts List for this Person */}
                      <div className="divide-y divide-red-100">
                        {group.items.map((suggestion) => (
                          <div
                            key={suggestion.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/80 transition-colors"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-start gap-2">
                                <Gift
                                  size={18}
                                  weight="duotone"
                                  className="text-red-600 shrink-0 mt-1"
                                />
                                <span className="text-base font-semibold text-gray-900 break-words">
                                  {suggestion.gift}
                                </span>
                              </div>
                              {suggestion.details && (
                                <p className="text-sm text-gray-600 pl-6 whitespace-pre-line break-words">
                                  {suggestion.details}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0 flex-wrap">
                              {suggestion.link && (
                                <a
                                  href={suggestion.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-3.5 rounded-lg transition-colors shadow-sm text-xs sm:text-sm"
                                >
                                  <ShoppingCart size={16} weight="bold" />
                                  <span>{t("giftSuggestions.buyButton")}</span>
                                </a>
                              )}

                              <button
                                type="button"
                                onClick={() => openEditModal(suggestion)}
                                title={t("giftSuggestions.editButton")}
                                aria-label={t("giftSuggestions.editButton")}
                                className="inline-flex items-center gap-1 text-gray-600 hover:text-blue-700 hover:bg-blue-50 border border-gray-200 hover:border-blue-200 py-2 px-2.5 rounded-lg transition-colors text-xs sm:text-sm"
                              >
                                <PencilSimple size={16} weight="bold" />
                                <span className="sm:hidden md:inline">
                                  {t("giftSuggestions.editButton")}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => openDeleteConfirm(suggestion)}
                                title={t("giftSuggestions.deleteButton")}
                                aria-label={t("giftSuggestions.deleteButton")}
                                className="inline-flex items-center gap-1 text-gray-600 hover:text-red-700 hover:bg-red-50 border border-gray-200 hover:border-red-200 py-2 px-2.5 rounded-lg transition-colors text-xs sm:text-sm"
                              >
                                <Trash size={16} weight="bold" />
                                <span className="sm:hidden md:inline">
                                  {t("giftSuggestions.deleteButton")}
                                </span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* No results for search */}
              {!loading &&
                !error &&
                !selectedPersonMissing &&
                suggestions.length > 0 &&
                filteredGroups.length === 0 && (
                  <div className="text-center py-10">
                    <p className="text-gray-600">
                      {t("giftSuggestions.noResults")}
                    </p>
                  </div>
                )}
            </PostCard>
          </div>
        </Layout>
      </PageTransition>

      {/* Add / Edit Modal */}
      <GiftSuggestionModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingSuggestion(null);
        }}
        onSave={handleSaveSuggestion}
        initialSuggestion={editingSuggestion}
        defaultPerson={defaultPersonForModal}
        knownPeople={knownPeople}
      />

      {/* Delete Confirmation Modal */}
      {deletingSuggestion && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            if (!isDeleting) {
              setDeletingSuggestion(null);
            }
          }}
        >
          <div
            className="bg-white rounded-xl shadow-xl border-2 border-red-200 p-5 sm:p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-red-700 mb-2">
              {t("giftSuggestions.deleteConfirmTitle")}
            </h3>
            <p className="text-gray-700 text-sm sm:text-base mb-4">
              {t("giftSuggestions.deleteConfirmMessage", {
                gift: deletingSuggestion.gift,
                person: deletingSuggestion.person,
              })}
            </p>

            {deleteError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingSuggestion(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg font-medium transition-colors"
              >
                {t("giftSuggestions.cancelButton")}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold rounded-lg transition-colors"
              >
                <Trash size={17} weight="bold" />
                {isDeleting
                  ? t("giftSuggestions.deletingButton")
                  : t("giftSuggestions.deleteButton")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apps Script URL Setup Modal */}
      {isSetupModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setIsSetupModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl border-2 border-red-200 p-5 sm:p-6 max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-red-100">
              <h3 className="text-lg font-bold text-red-700">
                {t("giftSuggestions.setupModalTitle")}
              </h3>
              <button
                type="button"
                onClick={() => setIsSetupModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X size={20} weight="bold" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
              {t("giftSuggestions.setupModalHelp")}
            </p>

            <form onSubmit={handleSaveScriptUrl} className="space-y-4">
              <input
                type="url"
                value={scriptUrlInput}
                onChange={(e) => setScriptUrlInput(e.target.value)}
                placeholder={t("giftSuggestions.setupUrlPlaceholder")}
                className="w-full px-3 py-2.5 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSetupModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium text-sm"
                >
                  {t("giftSuggestions.cancelButton")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg text-sm transition-colors"
                >
                  {t("giftSuggestions.setupSaveButton")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
