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
import LogicalConjuction from "@/components/automations/LogicalConjuction";
import { ConditionConnector } from "@/types/AutomationsTypes";
import AutomationConditions from "@/components/automations/conditions/AutomationConditions";
import AutomationResult from "@/components/automations/results/AutomationResults";
import Input from "@/components/common/Input"
import { shadowStyles } from "@/styles/shadowStyles";

const getAutomationUrl: string = "v1/automations/";

const sections = ["Enabled", "Disabled"]

const marginTopWrapper = 0;

function Automation(){
    // TODO: Change it to FORM
    const { automationId } = useLocalSearchParams()
    const [automation, setAutomation] = useState<AutomationDto | undefined>(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const httpClient = useHttpClient();
    const toast = useToast();
    const theme = useTheme();
    const [logicalConjuction, setLogicalConjuction] = useState<ConditionConnector>(automation?.conditionConnector ?? "And");
    
    const toggleLogicalConjunction = () => {
        setLogicalConjuction(logicalConjuction === "And" ? "Or" : "And");
    };

    useEffect(() => {

        const getAutomation = async () => {
            setLoading(true);
            const response = await httpClient.get(`${getAutomationUrl}${automationId}`);

            if (response.isSuccess){
                const content = (await response.response?.json()) as AutomationDto;
                console.log("Fetched Automation: ", content);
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

    const setIcon = (icon: string) => {
        setAutomation(prev => prev ? { ...prev, icon } : undefined);
    };

    const setSection = (section: string) => {
        setAutomation(prev => prev ? { ...prev, isEnabled: section === sections[0] } : undefined);
    };

    const setAutomationName = (name: string) => {
        setAutomation(prev => prev ? { ...prev, name: name } : undefined);
    };

    if (automation)
        return(
            <View style={styles.wrapper}>
                <View style={styles.automationTileWrapper}>
                    <AutomationTile automation={automation!} isPressDisabled={true}/>
                </View>
                
                <Input
                    error={""}
                    value={automation.name}
                    title="Name"
                    placeholder="Your automation name"
                    setValue={setAutomationName}
                />

                <View>
                    <IconSelector defaultIcon={automation.icon} onIconSelected={setIcon} />
                </View>

                <View>
                    <HorizontalSelector
                        options={sections}
                        selected={automation.isEnabled ? sections[0] : sections[1]}
                        onSelect={setSection}
                        optionAdditionalStyles={[
                            { backgroundColor: theme.current.colors.success},
                            { backgroundColor: theme.current.colors.error }
                        ]}
                        margin = {{ top: 10, right: 0, bottom: 10, left: 0 }}
                        textColorWhenSelected="onPrimary"/>
                </View>

                <View style={styles.ifElseTilesWraper}>
                    <ConditionResultTile>
                        <Text size={"large"} color={"onPrimary"} bold={true}>
                            If
                        </Text>
                    </ConditionResultTile>

                    
                    <LogicalConjuction onPress={toggleLogicalConjunction} logicalConjuction={logicalConjuction}/>
                </View>

                <View style={[{...styles.conditionsResultsWrapper}, shadowStyles.default]}>
                    <AutomationConditions conditions={automation?.conditions ?? []} />
                </View>
                
            
                <View style={styles.ifElseTilesWraper}>
                    <ConditionResultTile>
                        <Text size={"large"} color={"onPrimary"} bold={true}>
                            Then
                        </Text>
                    </ConditionResultTile>
                </View>
                
                <View style={styles.conditionsResultsWrapper}>
                    <AutomationResult results={automation?.results ?? []} />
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
        gap: "10",
        paddingHorizontal: 15,
    },

    automationTileWrapper: {
        alignItems: "center"
    },


    ifElseTilesWraper: {
        width: '50%',
        flexDirection: "row",
    },

    conditionsResultsWrapper: {
        marginTop: 5,
    }

});
