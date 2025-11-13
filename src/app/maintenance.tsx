import { SafeAreaView } from "react-native-safe-area-context";
import Text from "@/components/common/Text";
import { View, Image } from "react-native";
import Tile from "@/components/common/Tile";

function ForceUpgradePage() {
    return (
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <View>
                <Tile backgroundColor="primary" padding={0}>
                    <Image
                        source={require("../assets/icon.png")}
                        style={{
                            width: 128,
                            height: 128,
                            borderRadius: 16,
                        }}
                    />
                </Tile>
            </View>

            <Text size={"large"} color={"complementary"} style={{ paddingTop: 15 }}>
                Senswave is under maintenance
            </Text>

            <Text size={"medium"} color={"onBackground"} style={{ paddingTop: 10 }}>
                Please check for udpates in store.
            </Text>
        </SafeAreaView>
    );
}

export default ForceUpgradePage;
