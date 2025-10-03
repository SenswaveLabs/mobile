import AutomationTile from "@/components/automations/AutomationTile";
import Loading from "@/components/common/Loading";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { AutomationDto } from "@/types/AutomationsTypes";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import Text from "@/components/common/Text";

const getAutomationUrl: string = "v1/automations/";

const marginTopWrapper = 10;

function Automation(){
    const { automationId } = useLocalSearchParams()
    const [automation, setAutomation] = useState<AutomationDto | undefined>(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const httpClient = useHttpClient();
    const toast = useToast();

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
                <View>
                    <AutomationTile automation={automation!} isPressDisabled={true}/>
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
        marginTop: marginTopWrapper,
    }
});
