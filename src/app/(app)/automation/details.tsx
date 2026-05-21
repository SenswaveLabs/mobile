import ConfirmDialog from "@/components/common/ConfirmDialog";
import Loading from "@/components/common/Loading";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { AutomationDto } from "@/types/AutomationsTypes";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import AutomationForm from "@/components/automations/AutomationForm";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { useMenu } from "@/contexts/MenuProvider";

const automationUrl: string = "v1/automations/";

function Details() {
    const { automationId } = useLocalSearchParams();
    const [automation, setAutomation] = useState<AutomationDto | undefined>(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const httpClient = useHttpClient();
    const toast = useToast();
    const automations = useAutomationList();
    const menu = useMenu();
    const router = useRouter();

    useEffect(() => {
        const getAutomation = async () => {
            setLoading(true);
            const response = await httpClient.get(`${automationUrl}${automationId}`);

            if (response.isSuccess) {
                const content = (await response.response?.json()) as AutomationDto;
                console.log("Fetched Automation: ", content);
                setAutomation(content);
            } else {
                toast.error("Failed to load automation details.");
                const content = await response.response?.text();
                console.error("[Device Details] Error: " + content);
            }
            setLoading(false);
        };

        getAutomation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const deleteAutomation = async () => {
        console.log("[AutomationDetails] Delete Automation trigger");
        const response = await httpClient.delete(`${automationUrl}${automationId}`);

        if (response.isSuccess) {
            toast.success("Automation deleted successfully.");
            await automations.refresh();
        } else {
            toast.error("Failed to delete automation.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    const deleteClicked = () => {
        setShowDeleteDialog(true);
    };

    const addConditionClicked = () => {
        router.push({
            pathname: "automation/conditions/add",
            params: { automationId: automationId },
        });
    };

    const addResultClicked = () => {
        router.push({
            pathname: "automation/results/add",
            params: { automationId: automationId },
        });
    };

    useFocusEffect(() => {
        menu.initialize([
            {
                id: "DashboardAutomation",
                name: "Delete",
                onPress: deleteClicked,
            },
            {
                id: "AddCondition",
                name: "Add Condition",
                onPress: addConditionClicked,
            },
            {
                id: "AddResult",
                name: "Add Result",
                onPress: addResultClicked,
            },
        ]);
    });

    const editClicked = async (values: any) => {
        console.log("[Automation Details] Submitting values: ", values);

        if ("isEnabled" in values) {
            const changeStateMsg = { isEnabled: values.isEnabled };
            await httpClient.put(`${automationUrl}${automationId}/state`, changeStateMsg);
            delete values.isEnabled;
        }

        const response = await httpClient.patch(`${automationUrl}${automationId}`, values);

        if (response.isSuccess) {
            toast.success("Automation updated successfully.");
            await automations.refresh();
        } else {
            toast.error("Failed to update automation.");

            const data = await response.response?.text();
            console.error("[Automation Details] Error: " + data);
        }
    };

    if (loading) return <Loading />;

    return (
        <>
            <ConfirmDialog
                visible={showDeleteDialog}
                title="Remove Automation"
                content="Are you sure you want to remove this automation?"
                onConfirm={() => { setShowDeleteDialog(false); deleteAutomation(); }}
                onCancel={() => setShowDeleteDialog(false)}
            />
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
        </>
    );
}

export default Details;
