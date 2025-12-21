import Loading from "@/components/common/Loading";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { AutomationDto } from "@/types/AutomationsTypes";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import Text from "@/components/common/Text";
import AutomationForm from "@/components/automations/AutomationForm";

const getAutomationUrl: string = "v1/automations/";

function Details(){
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

    if (automation)
        return(
            <AutomationForm
                automationId={automation.id}
                initName={automation.name}
                initIcon={automation.icon}
                initIsEnabled={automation.isEnabled}
                initConditionConnector={automation.conditionConnector}
                initConditions={automation.conditions}
                initResults={automation.results}
                onSubmit={async () => {}}
                edit={true}
            />
        );
    
    return (<Text size={"large"} color={"onBackground"}>
            Error. Somethink wrong! 
            </Text>); // TODO: Refactor this. It should not be displayed in that way
}

export default Details;
