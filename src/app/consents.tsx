import Button from "@/components/common/Button";
import ImageButton from "@/components/common/ImageButton";
import Loading from "@/components/common/Loading";
import { useUser } from "@/contexts/domain/UserProvider";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { SafeAreaView, View } from "react-native";
import Text from "@/components/common/Text";

const ConsentsPage = () => {
    const user = useUser();
    const router = useRouter();

    const [loading, setLoading] = useState<boolean>(false);

    const cancelleClicked = async () => {
        console.info("[Consents Page] User did not agree to consents");

        router.replace("/start");
    }

    const acceptClicked = async () => {
        const result = await user.makeConsents();

        if (result.isSuccess) {
            await user.getUserData();
            router.replace("/");
        }
    }

    useEffect(() => {

        const fetchData = async () => {
            setLoading(true);
            await user.getUserData();
            setLoading(false);

            if (user.data.hasActiveConsent) {
                console.info("[Consents Page] User has active consent");
                router.replace("/");
            }
        };

        fetchData();

    }, []);

// todo: fix ui update text - test consents 

    return (
        <SafeAreaView style={{ flex: 1, alignItems: "center" }}>

            {
                loading ? (<Loading />) : (

                    <View style={{ flex: 1, alignItems: "center" }}>
                        <View style={{ height: "15%", width: "100%", justifyContent: "center", paddingTop: 30 }}>
                            <ImageButton onPress={cancelleClicked} marginStyles={{ marginLeft: 15 }} />
                        </View>
                        <View style={{ height: "85%", width: "100%", paddingHorizontal: 15, }}>
                            <Text size={"large"} color={"onBackground"} bold={true}>
                                We have made changes to our Privacy Policy and Terms and Conditions.
                            </Text>

                            <View style={{ alignItems: "center", width: "100%", }}>


                                <View style={{ flex: 1, flexDirection: "row" }}>
                                    <Button name={""} type="alternative" loading={false} onPress={cancelleClicked} />
                                    <Button name={""} loading={false} onPress={acceptClicked} />
                                </View>
                            </View>
                        </View>
                    </View>)}
        </SafeAreaView>
    );
};

export default ConsentsPage;