import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import { LegalDocument, useLegal } from "@/contexts/domain/LegalProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View, SafeAreaView, ScrollView } from "react-native";
import Markdown from "react-native-markdown-display";

const TermsAndConditions = () => {
    const legal = useLegal();
    const toast = useToast();
    const [loading, setLoading] = useState(false);
    const [policy, setPolicy] = useState<LegalDocument>();
    const router = useRouter();

    const backClicked = () => {
        router.back();
    };

    const loadPolicy = async () => {
        setLoading(true);

        try {
            const doc = await legal.getTerms();

            if (doc.isSuccess) {
                console.info("[Terms Page] Terms and conditions set.");
                setPolicy(doc.data!);
                return;
            }

            console.error("[Terms Page] Failed to load privacy policy");
            toast.error("Failed to load privacy policy");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPolicy();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <SafeAreaView style={{ flex: 1 }}>
            {loading ? (
                <Loading />
            ) : (
                <View style={{ flex: 1 }}>
                    <View
                        style={{
                            height: "15%",
                            width: "100%",
                            justifyContent: "center",
                            paddingTop: 30,
                        }}>
                        <ImageButton onPress={backClicked} marginStyles={{ marginLeft: 15 }} />
                    </View>
                    <ScrollView style={{ height: "85%", paddingHorizontal: 15, paddingBottom: 30 }}>
                        <View style={{ paddingBottom: 30 }}>
                            <Markdown>{policy?.content ?? ""}</Markdown>
                        </View>
                    </ScrollView>
                </View>
            )}
        </SafeAreaView>
    );
};

export default TermsAndConditions;
