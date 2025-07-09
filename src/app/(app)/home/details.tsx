import Button from "@/components/common/Button";
import Expander from "@/components/common/Expander";
import Loading from "@/components/common/Loading";
import DataSourceTile from "@/components/dataSource/tile/DataSourceTile";
import HomeForm from "@/components/home/HomeForm";
import HomeSharingList from "@/components/homeSharing/HomeSharingList";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { DataSourceDto } from "@/utils/models/dataSourceModels";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";

function DetailsPage() {
    const router = useRouter();
    const toast = useToast();
    const httpClient = useHttpClient();
    const homes = useHomes();
    const [loading, setLoading] = useState(false);
    const menu = useMenu();
    const [dataSource, setDataSource] = useState<DataSourceDto | undefined>(undefined);

    const editClicked = async (values: any) => {
        setLoading(true);

        const response = await httpClient.patch("v1/homes/" + homes.current?.id, values);

        if (response.isSuccess) {
            toast.success("Home updated.");
            await homes.setCurrent(homes.current?.id as string);
        } else {
            toast.httpError(response);
        }

        setLoading(false);
    };

    const deleteHome = async () => {
        const response = await httpClient.delete(`v1/homes/${homes.current!.id}`);

        if (response.isSuccess) {
            toast.success("Home deleted successfully.");
            await homes.initializeCurrentHome();
            router.replace("/");
        } else {
            toast.error("Failed to delete home.");
            const data = await response.response?.text();
            console.error("[Home Details] Error: " + data);
        }
    };

    const deleteAlert = () => {
        Alert.alert("Confirm Removal", `Are you sure you want to remove home?`, [
            {
                text: "Cancel",
                style: "cancel",
            },
            {
                text: "Remove",
                style: "destructive",
                onPress: deleteHome,
            },
        ]);
    };

    const leaveHome = async () => {
        try {
            setLoading(true);
            const response = await httpClient.delete(
                `v1/homes/sharings/leave/${homes.current!.id}`,
            );

            if (response.isSuccess) {
                toast.success("Left home successfully.");
                await homes.initializeCurrentHome();
                router.back();
            } else {
                toast.httpError(response);
            }
        } finally {
            setLoading(false);
        }
    };

    const leaveHomeAlert = () => {
        Alert.alert("Confirm Leave", `Are you sure to leave this home?`, [
            {
                text: "Cancel",
                style: "cancel",
            },
            {
                text: "Leave",
                style: "destructive",
                onPress: leaveHome,
            },
        ]);
    };

    const loadDataSource = async () => {
        setLoading(true);

        const response = await httpClient.get(
            "v1/datasources/brokers/" + homes.current?.dataSource?.id,
        );

        if (response.isSuccess) {
            const content = (await response.response?.json()) as DataSourceDto;
            setDataSource(content);
        } else {
            toast.error("Failed to get data source");
        }

        setLoading(false);
    };

    const onSelectDataSource = () => {
        router.push({ pathname: "home/dataSource/select" });
    };

    useEffect(() => {
        if (homes.current?.isOwner) {
            menu.initialize([
                {
                    name: "Delete",
                    onPress: deleteAlert,
                },
            ]);
        } else {
            menu.initialize([
                {
                    name: "Leave Home",
                    onPress: leaveHomeAlert,
                },
            ]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (homes.current?.isOwner && homes.current?.dataSource?.id) {
            loadDataSource();
        } else {
            setDataSource(undefined);
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [homes.current?.id]);

    if (loading || homes.loading) return <Loading />;

    return (
        <View style={{ flex: 1 }}>
            <HomeForm
                edit={true}
                onSubmit={editClicked}
                initIcon={homes.current!.icon}
                initName={homes.current!.name}
                initLatitude={homes.current!.location?.latitude}
                initLongitude={homes.current!.location?.longitude}
                initIsOwner={homes.current?.isOwner}>
                {homes.current?.isOwner && (
                    <View style={{ flex: 1 }}>
                        <Expander title="Data Source">
                            <View style={{ paddingHorizontal: 15, paddingBottom: 15 }}>
                                {dataSource?.id ? (
                                    <DataSourceTile
                                        id={dataSource?.id!}
                                        name={dataSource?.name!}
                                        server={dataSource?.url!}
                                        onClicked={onSelectDataSource}
                                    />
                                ) : (
                                    <Button
                                        name="Select Data Source for Home"
                                        onPress={onSelectDataSource}
                                        loading={false}
                                    />
                                )}
                            </View>
                        </Expander>

                        <Expander title="Sharing">
                            <View style={{ paddingHorizontal: 13, paddingBottom: 15 }}>
                                <HomeSharingList />
                            </View>
                        </Expander>
                    </View>
                )}
            </HomeForm>
        </View>
    );
}

export default DetailsPage;
