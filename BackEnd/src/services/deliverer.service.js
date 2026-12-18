import {
    setAvailability, getAvailability, listAvailableDeliverers
} from "../models/deliverer.models.js";
import { HttpError } from "../utils/errors.js";

export const setAvailabilityService = async (deliverer_id, { status, current_hostel }) => {
    if (!['online', 'offline'].includes(status)) {
        throw new HttpError(400, "status must be 'online' or 'offline'");
    }
    if (current_hostel !== undefined && current_hostel !== null && String(current_hostel).length > 255) {
        throw new HttpError(400, "current_hostel is too long");
    }
    return setAvailability(deliverer_id, status, current_hostel);
};

export const getMyAvailabilityService = async (deliverer_id) =>
    (await getAvailability(deliverer_id)) || { deliverer_id, status: 'offline', current_hostel: null };

export const listAvailableDeliverersService = (hostel) => listAvailableDeliverers(hostel);
