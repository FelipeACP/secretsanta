import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { X, Gift, FloppyDisk } from "@phosphor-icons/react";
import { GiftSuggestion, GiftSuggestionInput } from "../types";

interface GiftSuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: GiftSuggestionInput) => Promise<void>;
  initialSuggestion?: GiftSuggestion | null;
  defaultPerson?: string;
  knownPeople?: string[];
}

export function GiftSuggestionModal({
  isOpen,
  onClose,
  onSave,
  initialSuggestion,
  defaultPerson = "",
  knownPeople = [],
}: GiftSuggestionModalProps) {
  const { t } = useTranslation();
  const [person, setPerson] = useState("");
  const [gift, setGift] = useState("");
  const [details, setDetails] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPerson(initialSuggestion?.person || defaultPerson || "");
      setGift(initialSuggestion?.gift || "");
      setDetails(initialSuggestion?.details || "");
      setLink(initialSuggestion?.link || "");
      setFormError(null);
      setSaving(false);
    }
  }, [isOpen, initialSuggestion, defaultPerson]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen, saving, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!person.trim() || !gift.trim()) {
      setFormError(t("giftSuggestions.requiredFieldsError"));
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await onSave({
        person: person.trim(),
        gift: gift.trim(),
        details: details.trim(),
        link: link.trim() || undefined,
      });
      onClose();
    } catch (err) {
      console.error("Error saving gift suggestion:", err);
      setFormError(t("giftSuggestions.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const isEditing = Boolean(initialSuggestion);

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={() => {
        if (!saving) {
          onClose();
        }
      }}
    >
      <div
        className="bg-white rounded-xl shadow-xl border-2 border-red-200 p-5 sm:p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-red-100">
          <div className="flex items-center gap-2 text-red-700">
            <Gift size={24} weight="duotone" />
            <h2 className="text-xl font-bold font-['Cherry_Swash']">
              {isEditing
                ? t("giftSuggestions.modalEditTitle")
                : t("giftSuggestions.modalAddTitle")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label={t("giftSuggestions.cancelButton")}
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              {t("giftSuggestions.personLabel")} *
            </label>
            <input
              type="text"
              list="secret-santa-known-people"
              value={person}
              onChange={(e) => setPerson(e.target.value)}
              placeholder={t("giftSuggestions.personPlaceholder")}
              disabled={saving}
              required
              className="w-full px-3 py-2.5 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
            />
            {knownPeople.length > 0 && (
              <datalist id="secret-santa-known-people">
                {knownPeople.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              {t("giftSuggestions.giftLabel")} *
            </label>
            <input
              type="text"
              value={gift}
              onChange={(e) => setGift(e.target.value)}
              placeholder={t("giftSuggestions.giftPlaceholder")}
              disabled={saving}
              required
              autoFocus={Boolean(defaultPerson && !isEditing)}
              className="w-full px-3 py-2.5 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              {t("giftSuggestions.detailsLabel")}
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t("giftSuggestions.detailsPlaceholder")}
              disabled={saving}
              className="w-full px-3 py-2.5 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-y"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              {t("giftSuggestions.linkLabel")}
            </label>
            <input
              type="text"
              inputMode="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder={t("giftSuggestions.linkPlaceholder")}
              disabled={saving}
              className="w-full px-3 py-2.5 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
            />
          </div>

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg font-medium transition-colors"
            >
              {t("giftSuggestions.cancelButton")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-lg shadow-sm transition-colors"
            >
              <FloppyDisk size={18} weight="bold" />
              {saving
                ? t("giftSuggestions.savingButton")
                : t("giftSuggestions.saveButton")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
