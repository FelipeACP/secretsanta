import {
  ArrowCounterClockwise,
  CalendarBlank,
  CurrencyCircleDollar,
  MapPin,
  NotePencil,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { FixedRules } from "../types";
import {
  DEFAULT_FIXED_RULES,
  formatFixedRulesText,
  hasAnyFixedRule,
} from "../utils/fixedRules";
import {
  buildWhatsAppGroupRulesMessage,
  buildWhatsAppUrl,
  getGiftSuggestionsUrl,
} from "../utils/whatsapp";
import { CopyButton } from "./CopyButton";

interface SettingsProps {
  fixedRules: FixedRules;
  onChangeFixedRules: (rules: FixedRules) => void;
}

export function Settings({ fixedRules, onChangeFixedRules }: SettingsProps) {
  const { t } = useTranslation();

  const updateField = (field: keyof FixedRules, value: string) => {
    onChangeFixedRules({
      ...fixedRules,
      [field]: value,
    });
  };

  const formattedRules = formatFixedRulesText(fixedRules);
  const groupMessage = buildWhatsAppGroupRulesMessage(
    formattedRules,
    getGiftSuggestionsUrl()
  );
  const groupWhatsAppUrl = buildWhatsAppUrl(groupMessage);
  const hasRules = hasAnyFixedRule(fixedRules);

  return (
    <div className="space-y-4">
      <div className="p-4 bg-gray-50 rounded-lg space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="block text-sm font-semibold text-gray-800">
              {t("settings.fixedRulesSubtitle")}
            </h4>
            <p className="mt-1 text-xs text-gray-500">
              {t("settings.instructionsHelp")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeFixedRules({ ...DEFAULT_FIXED_RULES })}
            className="text-xs text-gray-500 hover:text-gray-800 inline-flex items-center gap-1 shrink-0 py-1 px-2 rounded hover:bg-gray-200 transition-colors"
            title={t("settings.restoreDefaults")}
          >
            <ArrowCounterClockwise size={14} weight="bold" />
            {t("settings.restoreDefaults")}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1">
              <CurrencyCircleDollar size={16} className="text-green-600" weight="bold" />
              {t("settings.budgetLabel")}
            </label>
            <input
              type="text"
              value={fixedRules.budget}
              onChange={(e) => updateField("budget", e.target.value)}
              className="w-full p-2 border rounded text-sm"
              placeholder={t("settings.budgetPlaceholder")}
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1">
              <CalendarBlank size={16} className="text-red-600" weight="bold" />
              {t("settings.dateLabel")}
            </label>
            <input
              type="text"
              value={fixedRules.date}
              onChange={(e) => updateField("date", e.target.value)}
              className="w-full p-2 border rounded text-sm"
              placeholder={t("settings.datePlaceholder")}
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1">
            <MapPin size={16} className="text-blue-600" weight="bold" />
            {t("settings.locationLabel")}
          </label>
          <input
            type="text"
            value={fixedRules.location}
            onChange={(e) => updateField("location", e.target.value)}
            className="w-full p-2 border rounded text-sm"
            placeholder={t("settings.locationPlaceholder")}
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1">
            <NotePencil size={16} className="text-amber-600" weight="bold" />
            {t("settings.notesLabel")}
          </label>
          <textarea
            value={fixedRules.notes}
            onChange={(e) => updateField("notes", e.target.value)}
            className="w-full p-2 border rounded min-h-[90px] text-sm"
            placeholder={t("settings.notesPlaceholder")}
          />
        </div>

        {hasRules && (
          <div className="pt-2 border-t border-gray-200 flex flex-col sm:flex-row gap-2">
            <a
              href={groupWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 p-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded flex items-center justify-center gap-2 transition-colors"
            >
              <WhatsappLogo size={18} weight="fill" />
              {t("settings.sendRulesWhatsApp")}
            </a>

            <CopyButton
              textToCopy={groupMessage}
              className="flex-1 p-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-medium rounded flex items-center justify-center gap-2 transition-colors"
            >
              {t("settings.copyRulesGroup")}
            </CopyButton>
          </div>
        )}
      </div>
    </div>
  );
}
