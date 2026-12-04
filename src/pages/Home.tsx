import { useState } from "react";
import { RulesModal } from "../components/RulesModal";
import { GeneratedPairs, generatePairs } from "../utils/generatePairs";
import { Accordion } from "../components/Accordion";
import { AccordionContainer } from "../components/AccordionContainer";
import { ParticipantsList } from "../components/ParticipantsList";
import { ParticipantsTextView } from "../components/ParticipantsTextView";
import { SecretSantaLinks } from "../components/SecretSantaLinks";
import { FixedRules, Participant, Rule } from "../types";
import { Link } from "react-router-dom";
import { PostCard } from "../components/PostCard";
import { useTranslation } from "react-i18next";
import { MenuItem } from "../components/SideMenu";
import { PageTransition } from "../components/PageTransition";
import {
  CalendarBlank,
  Code,
  CurrencyCircleDollar,
  Gift,
  MapPin,
  PencilSimple,
  Rows,
} from "@phosphor-icons/react";
import { Settings } from "../components/Settings";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { Layout } from "../components/Layout";
import {
  DEFAULT_FIXED_RULES,
  formatFixedRulesText,
  hasAnyFixedRule,
  migrateFixedRules,
} from "../utils/fixedRules";

function migrateParticipants(value: any) {
  // The first release of the new tool used an array of participants.
  if (Array.isArray(value)) {
    const migrated: Record<string, Participant> = {};
    const ids = new Map<string, string>();

    for (const participant of value) {
      const id = crypto.randomUUID();
      ids.set(participant.name, id);
    }

    for (const participant of value) {
      const id = ids.get(participant.name)!;

      migrated[id] = {
        id,
        name: participant.name,
        rules: participant.rules
          .map(
            ({
              type,
              targetParticipant,
            }: {
              type: string;
              targetParticipant: string;
            }) => {
              const targetParticipantId = ids.get(targetParticipant);
              return targetParticipantId ? { type, targetParticipantId } : null;
            },
          )
          .filter((rule: any): rule is Rule => {
            return !!rule;
          }),
      };

      console.log(migrated);
    }

    return migrated;
  }

  return value;
}

function migrateAssignments(value: any) {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return null;
    }

    console.log({
      hash: ``,
      pairings: value.map(([giver, receiver]) => ({
        giver: { id: ``, name: giver },
        receiver: { id: ``, name: receiver },
      })),
    });

    return {
      hash: ``,
      pairings: value.map(([giver, receiver]) => ({
        giver: { id: ``, name: giver },
        receiver: { id: ``, name: receiver },
      })),
    };
  }

  return value;
}

export function Home() {
  const { t } = useTranslation();
  const [isTextView, setIsTextView] = useState(false);

  const [participants, setParticipants] = useLocalStorage<
    Record<string, Participant>
  >("secretSantaParticipants", {}, migrateParticipants);
  const [assignments, setAssignments] = useLocalStorage<GeneratedPairs | null>(
    "secretSantaAssignments",
    null,
    migrateAssignments,
  );
  const [fixedRules, setFixedRules] = useLocalStorage<FixedRules>(
    "secretSantaFixedRules",
    (() => {
      try {
        const legacyRaw = localStorage.getItem("secretSantaInstructions");
        if (legacyRaw) {
          const legacyParsed = JSON.parse(legacyRaw);
          if (typeof legacyParsed === "string" && legacyParsed.trim()) {
            return migrateFixedRules(null, legacyParsed);
          }
        }
      } catch {
        // Ignora caso não seja JSON válido
      }
      return { ...DEFAULT_FIXED_RULES };
    })(),
    (val) => migrateFixedRules(val),
  );

  const formattedFixedRules = formatFixedRulesText(fixedRules);

  const [selectedParticipantId, setSelectedParticipantId] = useState<
    string | null
  >(null);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const [openSection, setOpenSection] = useState<
    "participants" | "links" | "settings"
  >("participants");

  const handleGeneratePairs = () => {
    const assignments = generatePairs(participants);
    if (assignments === null) {
      alert(
        Object.keys(participants).length < 2
          ? t("errors.needMoreParticipants")
          : t("errors.invalidPairs"),
      );
      return;
    }

    setAssignments(assignments);
    setOpenSection("links");
  };

  const menuItems = [
    <MenuItem
      key={`giftSuggestions`}
      to="/gift-suggestions"
      icon={<Gift className={`text-green-600`} weight={`bold`} />}
    >
      {t(`giftSuggestions.menuTitle`)}
    </MenuItem>,
  ];

  const toggleViewButton = (
    <button
      onClick={(e) => {
        e.stopPropagation();
        setIsTextView(!isTextView);
      }}
      className="p-2 text-gray-200 hover:bg-gray-700 rounded-full"
      title={t(
        isTextView
          ? "participants.switchToFormView"
          : "participants.switchToTextView",
      )}
    >
      {isTextView ? (
        <Rows size={20} weight={`bold`} />
      ) : (
        <Code size={20} weight={`bold`} />
      )}
    </button>
  );

  return (
    <>
      <PageTransition>
        <Layout menuItems={menuItems}>
          <div className="lg:flex-[6_6_0%]">
            <PostCard>
              <div className="space-y-4">
                <h1 className="text-xl sm:text-2xl font-bold text-red-700">
                  {t("home.title")}
                </h1>

                {hasAnyFixedRule(fixedRules) && (
                  <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-lg space-y-2.5 text-sm text-gray-700">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-semibold text-red-800">
                        {t("home.fixedRulesCardTitle")}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setOpenSection("settings")}
                        className="text-xs text-red-700 hover:text-red-900 inline-flex items-center gap-1 font-medium"
                      >
                        <PencilSimple size={14} weight="bold" />
                        {t("home.editFixedRules")}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {fixedRules.budget.trim() && (
                        <div className="flex items-center gap-2">
                          <CurrencyCircleDollar
                            size={18}
                            className="text-green-600 shrink-0"
                            weight="bold"
                          />
                          <span>
                            <strong>{t("settings.budgetShort")}:</strong>{" "}
                            {fixedRules.budget.trim()}
                          </span>
                        </div>
                      )}
                      {fixedRules.date.trim() && (
                        <div className="flex items-center gap-2">
                          <CalendarBlank
                            size={18}
                            className="text-red-600 shrink-0"
                            weight="bold"
                          />
                          <span>
                            <strong>{t("settings.dateShort")}:</strong>{" "}
                            {fixedRules.date.trim()}
                          </span>
                        </div>
                      )}
                      {fixedRules.location.trim() && (
                        <div className="flex items-center gap-2">
                          <MapPin
                            size={18}
                            className="text-blue-600 shrink-0"
                            weight="bold"
                          />
                          <span>
                            <strong>{t("settings.locationShort")}:</strong>{" "}
                            {fixedRules.location.trim()}
                          </span>
                        </div>
                      )}
                    </div>

                    {fixedRules.notes.trim() && (
                      <p className="text-xs sm:text-sm text-gray-600 whitespace-pre-wrap pt-1 border-t border-amber-200/70">
                        {fixedRules.notes.trim()}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-1">
                  <Link
                    to="/gift-suggestions"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-green-800"
                  >
                    <Gift size={18} weight="bold" />
                    {t("home.goToGiftSuggestions")}
                  </Link>
                </div>
              </div>
            </PostCard>
          </div>

          <div className="lg:order-none lg:flex-[5_5_0%]">
            <AccordionContainer>
              <Accordion
                title={t("participants.title")}
                isOpen={openSection === "participants"}
                onToggle={() => setOpenSection("participants")}
                action={toggleViewButton}
              >
                {isTextView ? (
                  <ParticipantsTextView
                    participants={participants}
                    onChangeParticipants={setParticipants}
                    onGeneratePairs={handleGeneratePairs}
                  />
                ) : (
                  <ParticipantsList
                    participants={participants}
                    onChangeParticipants={setParticipants}
                    onOpenRules={(id) => {
                      setSelectedParticipantId(id);
                      setIsRulesModalOpen(true);
                    }}
                    onGeneratePairs={handleGeneratePairs}
                  />
                )}
              </Accordion>

              <Accordion
                title={t("settings.title")}
                isOpen={openSection === "settings"}
                onToggle={() => setOpenSection("settings")}
              >
                <Settings
                  fixedRules={fixedRules}
                  onChangeFixedRules={setFixedRules}
                />
              </Accordion>

              {assignments && (
                <Accordion
                  title={t("links.title")}
                  isOpen={openSection === "links"}
                  onToggle={() => setOpenSection("links")}
                >
                  <SecretSantaLinks
                    assignments={assignments}
                    instructions={formattedFixedRules}
                    participants={participants}
                    onGeneratePairs={handleGeneratePairs}
                  />
                </Accordion>
              )}
            </AccordionContainer>
          </div>
        </Layout>
      </PageTransition>
      {isRulesModalOpen && selectedParticipantId && (
        <RulesModal
          isOpen={isRulesModalOpen}
          onClose={() => setIsRulesModalOpen(false)}
          participants={participants}
          participantId={selectedParticipantId}
          onChangeParticipants={setParticipants}
        />
      )}
    </>
  );
}
