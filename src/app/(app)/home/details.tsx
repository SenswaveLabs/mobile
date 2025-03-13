import Loading from "@/components/common/Loading";
import HomeForm from "@/components/home/homeForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import React, { useState } from "react";
import { View } from "react-native";

function DetailsPage() {
    const toast = useToast();
    const httpClient = useHttpClient();
    const homes = useHomes();
    const [loading, setLoading] = useState(false);

    const editClicked = async (values: any) => {
        setLoading(true);

        const response = await httpClient.patch("v1/homes/" + homes.current?.id, values);

        if (response.isSuccess) {
            toast.success("Home updated.");
            await homes.setCurrent(homes.current?.id as string);
        } else {
            const content = await response.response?.text();
            console.error(content);
            toast.error("Failed to update home.");
        }

        setLoading(false);
    };

    if (loading) return <Loading />;

    return (
        <View style={{ flex: 1 }}>
            <HomeForm
                edit={true}
                onSubmit={editClicked}
                initIcon={homes.current!.icon}
                initName={homes.current!.name}
                initLatitude={homes.current!.location?.latitude}
                initLongitude={homes.current!.location?.longitude}
                initIsOwner={homes.current?.isOwner}></HomeForm>
        </View>
    );
}

export default DetailsPage;
