import Loading from "@/components/common/Loading";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { AutomationDto } from "@/types/AutomationsTypes";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import Text from "@/components/common/Text";
import AutomationForm from "@/components/automations/AutomationForm";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";

const automationUrl: string = "v1/automations/";

function Details(){
    const { automationId } = useLocalSearchParams()
    const [automation, setAutomation] = useState<AutomationDto | undefined>(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const httpClient = useHttpClient();
    const toast = useToast();
    const automations = useAutomationList();
    
    useEffect(() => {

        const getAutomation = async () => {
            setLoading(true);
            const response = await httpClient.get(`${automationUrl}${automationId}`);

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

    const editClicked = async (values: any) => {
        console.log("[Automation Details] Submitting values: ", values);

        if ("isEnabled" in values) {
            const changeStateMsg = { isEnabled: values.isEnabled };
            await httpClient.put(`${automationUrl}${automationId}/state`, changeStateMsg);
            delete values.isEnabled;
        }

        const response = await httpClient.patch(`${automationUrl}${automationId}`, values);

        if (response.isSuccess) {
            toast.success("Automation edited successfully.");
            await automations.refresh();
        } else {
            toast.error("Failed to edit automation.");

            const data = await response.response?.text();
            console.error("[Automation Details] Error: " + data);
        }
    };

    if (loading)
        return (<Loading/>);

    
    return(
        <AutomationForm
            automationId={automation?.id}
            initName={automation?.name}
            initIcon={automation?.icon}
            initIsEnabled={automation?.isEnabled}
            initConditionConnector={automation?.conditionConnector}
            initConditions={automation?.conditions}
            initResults={automation?.results}
            onSubmit={editClicked}
            edit={true}
        />
    );
    
    
}

export default Details;
