import { Link, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

const SubscriptionDetail = () => {
    const { id } = useLocalSearchParams();
    return (
        <View className="flex-1 items-center justify-center bg-background">
            <Text className="text-xl font-bold text-success">
                Subscription Detail: {id}
            </Text>
            <Link href="/" className="bg-primary color-white p-5">Home</Link>
        </View>
    );
};

export default SubscriptionDetail;