package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.stereotype.Component;

/** Kiểm tra người đang đăng nhập là Trưởng phòng ban phụ trách cơ sở vật chất. */
@Component
public class FacilityHeadGuard {
    private final PeopleFacilityClient people;
    private final Actor actor;

    public FacilityHeadGuard(PeopleFacilityClient people, Actor actor) {
        this.people = people;
        this.actor = actor;
    }

    public boolean isFacilityHead(String orgId) {
        return actor.owner() || people.facilityHeadIds(orgId).contains(actor.userId());
    }

    public void requireFacilityHead(String orgId) {
        if (!isFacilityHead(orgId)) throw new AppException(ErrorCode.FACILITY_HEAD_REQUIRED);
    }
}
