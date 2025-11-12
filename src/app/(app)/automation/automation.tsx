import AutomationTile from "@/components/automations/AutomationTile";
import Loading from "@/components/common/Loading";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { AutomationDto } from "@/types/AutomationsTypes";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import Text from "@/components/common/Text";
import IconSelector from "@/components//common/IconSelector";
import HorizontalSelector from "@/components/common/HorizontalSelector";
import ConditionResultTile from "@/components/automations/ConditionResultTile";
import { useTheme } from "@/contexts/ThemeProvider";



const getAutomationUrl: string = "v1/automations/";
const DefaultAutomationIcon: string = "keypad-outline";

const sections = ["Enabled", "Disabled"]

const marginTopWrapper = 10;

function Automation(){
    const { automationId } = useLocalSearchParams()
    const [automation, setAutomation] = useState<AutomationDto | undefined>(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const httpClient = useHttpClient();
    const toast = useToast();
    const [icon, setIcon] = useState(automation?.icon);
    const [section, setSection] = useState(sections[0]) // TODO: It should be depends on automation
    const theme = useTheme();
    
    

    useEffect(() => {

        const getAutomation = async () => {
            setLoading(true);
            const response = await httpClient.get(`${getAutomationUrl}${automationId}`);

            if (response.isSuccess){
                const content = (await response.response?.json()) as AutomationDto;
                setAutomation(content);
            } else {
                toast.error("[Automation] Fail to get Automation of id: " + automationId);
                const content = await response.response?.text();
                console.error("[Device Details] Error: " + content);
            }
            setLoading(false);
        }
        
        getAutomation();

    }, []);


    if (loading)
        return (<Loading/>);

    if (automation)
        return(
            <View style={styles.wrapper}>
                <View style={styles.automationTileWrapper}>
                    <AutomationTile automation={automation!} isPressDisabled={true}/>
                </View>

                <View style={styles.iconWrapper}>
                    <IconSelector defaultIcon={icon} onIconSelected={setIcon} />
                </View>
                
                <HorizontalSelector
                    options={sections}
                    selected={section}
                    onSelect={setSection}
                    firstOptionStyle={{backgroundColor: "green"}}/>

                <View style={styles.ifElseTilesWraper}>
                    <ConditionResultTile>
                        <Text size={"large"} color={"onPrimary"} bold={true}>
                            If
                        </Text>
                    </ConditionResultTile>

                    <ConditionResultTile>
                        <Text size={"large"} color={"onPrimary"} bold={true}>
                            ANY
                        </Text>
                    </ConditionResultTile>
                </View>

                <View style={styles.ifElseTilesWraper}>
                    <ConditionResultTile>
                        <Text size={"large"} color={"onPrimary"} bold={true}>
                            Then
                        </Text>
                    </ConditionResultTile>
                </View>
                

            </View>
        );
    
    return (<Text size={"large"} color={"onBackground"}>
            Error. Somethink wrong! 
            </Text>); // TODO: Refactor this. It should not be displayed in that way
}

export default Automation;

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
        marginTop: marginTopWrapper,
        gap: "10"
    },
    automationTileWrapper: {
        alignItems: "center"
    },
    iconWrapper: {
        paddingHorizontal: 15
    },
    ifElseTilesWraper:{
        flexDirection: "row",
        paddingHorizontal: 15
    }
});
