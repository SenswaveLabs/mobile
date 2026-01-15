import ImageButton from "@/components/common/ImageButton";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Text from "@/components/common/Text";
import PrivacyPolicy from "@/components/user/PrivacyPolicy";

const Privacy = () => {
    const router = useRouter();

    const backClicked = () => {
        router.back();
    };

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>
                <View
                    style={{
                        width: "100%",
                        paddingTop: 30,
                        paddingBottom: 25,
                        flexDirection: "row",
                    }}>
                    <ImageButton onPress={backClicked} marginStyles={{ marginLeft: 15 }} />
                    <Text
                        size={"large"}
                        style={{ marginTop: 10, marginLeft: 15 }}
                        color={"complementary"}>
                        Privacy Policy
                    </Text>
                </View>
                <PrivacyPolicy />
            </View>
        </SafeAreaView>
    );
};

export default Privacy;
