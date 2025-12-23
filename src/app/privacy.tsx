import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import { useLegal, LegalDocument } from "@/contexts/domain/LegalProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View, SafeAreaView } from "react-native";
import Text from "@/components/common/Text";

const PrivacyPolicy = () => {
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
            const doc = await legal.getPrivacy();

            if (doc.isSuccess) {
                console.info("Privacy policy set.");
                setPolicy(doc.data!);
                return;
            }

            console.error("Failed to load privacy policy");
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
                            width: "100%",
                            paddingTop: 30,
                            paddingBottom: 25,
                            flexDirection: "row",
                        }}>
                        <ImageButton onPress={backClicked} marginStyles={{ marginLeft: 15 }} />
                        <Text size={"large"} style={{ marginTop: 10, marginLeft: 15 }} color={"complementary"}>
                            Privacy Policy
                        </Text>
                    </View>
                    <PrivacyPolicy />
                </View>
            )}
        </SafeAreaView>
    );
};

export default PrivacyPolicy;
