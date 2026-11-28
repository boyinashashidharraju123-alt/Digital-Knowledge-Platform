package com.klu.access.repository;

import com.klu.access.entity.UserSubscription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UserSubscriptionRepository extends JpaRepository<UserSubscription, Long> {
    List<UserSubscription> findByUsername(String username);
    List<UserSubscription> findByUsernameAndActive(String username, boolean active);
    boolean existsByUsernameAndResourceIdentifierAndActive(String username, String resourceIdentifier, boolean active);
}
