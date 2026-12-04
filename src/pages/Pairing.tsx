import "@fontsource/dancing-script/700.css";
import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { decryptText } from "../utils/crypto";
import { decodeCompactPairingToken } from "../utils/links";
import { PostCard } from "../components/PostCard";
import { Trans, useTranslation } from "react-i18next";
import { MenuItem } from "../components/SideMenu";
import { ArrowLeft, Gift, Info, Plus } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import CryptoJS from "crypto-js";
import { Layout } from "../components/Layout";
import { ReceiverData } from "../types";

async function loadPairing(
  searchParams: URLSearchParams
): Promise<[string, ReceiverData]> {
  // Legacy pairings, not generated anymore; remove after 2025-01-01
  if (
    searchParams.has(`name`) &&
    searchParams.has(`key`) &&
    searchParams.has(`pairing`)
  ) {
    const name = searchParams.get(`name`)!;
    const key = searchParams.get(`key`)!;
    const pairing = searchParams.get(`pairing`)!;

    return [
      name,
      { name: CryptoJS.AES.decrypt(pairing, key).toString(CryptoJS.enc.Utf8) },
    ];
  }

  if (searchParams.has(`to`)) {
    const from = searchParams.get("from")!;
    const to = searchParams.get("to")!;
    const decrypted = await decryptText(to);

    try {
      // Try to parse as JSON first (new format with hint)
      const data = JSON.parse(decrypted) as ReceiverData;
      return [from, data];
    } catch {
      // If parsing fails, it's the old format (just the name)
      return [from, { name: decrypted, hint: undefined } as ReceiverData];
    }
  }

  throw new Error(`Missing key or to parameter in search params`);
}

export function Pairing() {
  const { t } = useTranslation();
  const { token } = useParams<{ token?: string }>();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<[string, ReceiverData] | null>(
    null
  );
  const [instructions, setInstructions] = useState<string | null>(null);

  useEffect(() => {
    const decryptReceiver = async () => {
      try {
        if (token) {
          const decoded = await decodeCompactPairingToken(token);
          setAssignment([decoded.giver, decoded.receiver]);
          setInstructions(decoded.instructions);
        } else {
          setAssignment(await loadPairing(searchParams));
          setInstructions(searchParams.get("info"));
        }
      } catch (err) {
        console.error("Decryption error:", err);
        setError(t("pairing.error"));
      } finally {
        setLoading(false);
      }
    };

    decryptReceiver();
  }, [token, searchParams, t]);

  if (error) {
    return (
      <div className="min-h-screen bg-red-700 flex items-center justify-center">
        <div className="text-xl text-white">{error}</div>
      </div>
    );
  }

  const menuItems = [
    <MenuItem
      key="startYourOwn"
      to="/"
      icon={<ArrowLeft className="text-red-700" weight="bold" />}
    >
      {t("pairing.startYourOwn")}
    </MenuItem>,
    <MenuItem
      key="giftSuggestions"
      to="/gift-suggestions"
      icon={<Gift className="text-green-600" weight="bold" />}
    >
      {t("giftSuggestions.menuTitle")}
    </MenuItem>,
  ];

  return (
    <Layout menuItems={menuItems}>
      <div className="w-full max-w-2xl">
        {!loading && assignment && (
          <motion.div
            initial={{ rotateZ: -360 * 1, scale: 0 }}
            animate={{ rotateZ: 0, scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ ease: `easeIn`, duration: 0.6 }}
          >
            <PostCard>
              <h1 className="text-3xl font-bold mb-6 text-center text-red-700">
                {t("pairing.title")}
              </h1>
              <p className="mb-6 text-center text-gray-600">
                <Trans
                  i18nKey="pairing.assignment"
                  components={{
                    name: (
                      <span className="font-semibold">{assignment![0]}</span>
                    ),
                  }}
                />
              </p>
              <div className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold text-center p-4 sm:p-6 font-dancing-script break-words">
                {assignment[1].name}
              </div>
              {(instructions || assignment[1].hint) && (
                <div className="mt-6 space-y-3">
                  {assignment[1].hint && (
                    <div className="flex p-4 bg-amber-50 border border-amber-200 rounded-lg leading-6 text-gray-700 whitespace-pre-wrap">
                      <div className="mr-3 shrink-0 text-amber-600 mt-0.5">
                        <Gift size={22} weight="bold" />
                      </div>
                      <div>
                        <p className="font-semibold text-amber-900 text-sm mb-0.5">
                          {t("pairing.receiverHintTitle", {
                            name: assignment[1].name,
                          })}
                        </p>
                        <p className="text-sm">{assignment[1].hint}</p>
                      </div>
                    </div>
                  )}
                  {instructions && (
                    <div className="flex p-4 bg-gray-50 border border-gray-200 rounded-lg leading-6 text-gray-700 whitespace-pre-wrap">
                      <div className="mr-3 shrink-0 text-red-700 mt-0.5">
                        <Info size={22} weight="bold" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm mb-1">
                          {t("pairing.rulesTitle")}
                        </p>
                        <p className="text-sm">{instructions}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-red-100 flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  to={`/gift-suggestions?person=${encodeURIComponent(
                    assignment[1].name
                  )}`}
                  className="inline-flex items-center justify-center gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors shadow-sm text-sm sm:text-base"
                >
                  <Gift size={18} weight="bold" />
                  <span>
                    {t("pairing.viewReceiverGifts", {
                      name: assignment[1].name,
                    })}
                  </span>
                </Link>

                <Link
                  to={`/gift-suggestions?addFor=${encodeURIComponent(
                    assignment[0]
                  )}`}
                  className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors shadow-sm text-sm sm:text-base"
                >
                  <Plus size={18} weight="bold" />
                  <span>{t("pairing.addMyGifts")}</span>
                </Link>
              </div>
            </PostCard>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
