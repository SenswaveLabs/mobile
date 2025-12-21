import { ConditionConnector, AutomationConditionDto, AutomationResultDto  } from "@/types/AutomationsTypes";
import { View, StyleSheet, ScrollView } from "react-native";
import Text from "@/components/common/Text";
import IconSelector from "@/components//common/IconSelector";
import HorizontalSelector from "@/components/common/HorizontalSelector";
import ConditionResultTile from "@/components/automations/ConditionResultTile";
import { useTheme } from "@/contexts/ThemeProvider";
import LogicalConjuction from "@/components/automations/LogicalConjuction";
import AutomationConditions from "@/components/automations/conditions/AutomationConditions";
import AutomationResult from "@/components/automations/results/AutomationResults";
import Input from "@/components/common/Input"
import { shadowStyles } from "@/styles/shadowStyles";
import { useState } from "react";
import AutomationTile from "@/components/automations/AutomationTile";
import ImageButton from "@/components/common/ImageButton";


const marginTopWrapper = 0;
const sections = ["Enabled", "Disabled"]

interface AutomationFormProps {
    automationId?: string;
    initName?: string;
    initIcon?: string;
    
    initIsEnabled?: boolean;
    initConditionConnector?: ConditionConnector;

    initConditions?: AutomationConditionDto[];
    initResults?: AutomationResultDto[];

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
}

export default function AutomationForm({
    automationId,
    initName = '',
    initIcon = 'flash-outline',
    initIsEnabled = true,
    initConditionConnector = 'And',
    initConditions = [],
    initResults = [],
    onSubmit,
    edit = false,
}: AutomationFormProps) {
    const [automationName, setAutomationName] = useState<string>(initName? initName : '');
    const [automationIcon, setAutomationIcon] = useState<string>(initIcon? initIcon : 'flash-outline');
    const [automationIsEnabled, setAutomationIsEnabled] = useState<boolean>(initIsEnabled);
    const [logicalConjuction, setLogicalConjuction] = useState<ConditionConnector>(initConditionConnector? initConditionConnector : 'And');
    const [automationConditions, setAutomationConditions] = useState<AutomationConditionDto[]>(initConditions);
    const [automationResults, setAutomationResults] = useState<AutomationResultDto[]>(initResults);
    const theme = useTheme();
    const [loading, setLoading] = useState(false);
    
    
    const toggleLogicalConjunction = () => {
        setLogicalConjuction(logicalConjuction === "And" ? "Or" : "And");
    };

    return (
        <View style={styles.wrapper}>
            <View style={styles.automationTileWrapper}>
                <AutomationTile 
                    automationId={automationId ? automationId : ""}
                    automationName={automationName}
                    automationIcon={automationIcon}
                    automationIsEnabled={automationIsEnabled}
                    isPressDisabled={true}/>
            </View>
            
            <Input
                error={""}
                value={automationName}
                title="Name"
                placeholder="Your automation name"
                setValue={setAutomationName}
            />

            <View>
                <IconSelector defaultIcon={automationIcon} onIconSelected={setAutomationIcon} />
            </View>

            <View>
                <HorizontalSelector
                    options={sections}
                    selected={automationIsEnabled? sections[0] : sections[1]}
                    onSelect={(value) => setAutomationIsEnabled(value === sections[0])}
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
                <AutomationConditions conditions={automationConditions?? []} />
            </View>
            
        
            <View style={styles.ifElseTilesWraper}>
                <ConditionResultTile>
                    <Text size={"large"} color={"onPrimary"} bold={true}>
                        Then
                    </Text>
                </ConditionResultTile>
            </View>
            
            <View style={styles.conditionsResultsWrapper}>
                <AutomationResult results={automationResults ?? []} />
            </View>
        </View>
    )
}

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
    },

    buttonContainer: {
        position: "absolute",
        bottom: 0,
        right: 15,
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 15,
    }

});